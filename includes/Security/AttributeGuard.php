<?php
/**
 * Serverseitige Prüfung der Attribute von cf65-Blöcken beim Speichern
 * (UMSETZPLAN Kap. 7.2: „Jede Prüfung, die im UI passiert, wird serverseitig
 * wiederholt“).
 *
 * Läuft auf `wp_insert_post_data` (nach kses) für jeden gespeicherten Inhalt –
 * Editor, REST, XML-RPC, Import. Geprüft werden nur Attribute, die der Block
 * in block.json deklariert:
 *
 * - Typ laut `attributes` (string/number/integer/boolean/object/array)
 * - Stilwerte aus `supports.cf65.styles` über den Sanitizer; responsive
 *   Werte nur mit bekannten Geräten
 * - URLs aus `supports.cf65.urls` (`link` oder `image`)
 * - Bindungen im Attribut `dynamic`, nur für Attribute aus
 *   `supports.cf65.dynamic` ({@see Binding}: rein strukturell)
 * - `uniqueId`
 * - Rechte aus `supports.cf65.capabilities` ({@see CapabilityGuard}); ohne
 *   Berechtigung bleibt der bisher gespeicherte Wert desselben Blocks
 * - Bedingungen im Attribut `cf65Conditions` – an jedem Block, auch Core
 *   ({@see Rules})
 *
 * Ungültige Werte werden entfernt (bzw. auf den bereinigten Wert gesetzt).
 * Nicht deklarierte Attribute bleiben erhalten (Downgrade-Sicherheit); sie
 * werden nirgends ausgegeben. RichText-Inhalte filtert WordPress per kses.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Security;

use Cf65\Blocks\Advanced\BackgroundVideo;
use Cf65\Blocks\Advanced\BorderAnimation;
use Cf65\Blocks\Advanced\CustomCss;
use Cf65\Blocks\Advanced\Dividers;
use Cf65\Blocks\Advanced\IconStyle;
use Cf65\Blocks\Advanced\Motion;
use Cf65\Blocks\Advanced\Shapes;
use Cf65\Blocks\Advanced\Visibility;
use Cf65\Blocks\Blocks\Registry;
use Cf65\Blocks\Conditions\Rules;
use Cf65\Blocks\Dynamic\Binding;
use Cf65\Blocks\Settings\BlockStyles;
use Cf65\Blocks\Styles\CssGenerator;

/**
 * Bereinigt cf65-Block-Attribute im Post-Content.
 */
final class AttributeGuard {

	/** Maximale Verschachtelungstiefe (Schutz vor manipuliertem Inhalt). */
	private const MAX_DEPTH = 64;

	/**
	 * Konstruktor.
	 *
	 * @param CapabilityGuard $capabilities  Rechteprüfung.
	 * @param \Closure|null   $type_resolver Liefert zu einem Blocknamen
	 *                                       `array{attributes: array, supports: array}` oder null
	 *                                       (Standard: Block-Registry).
	 */
	public function __construct(
		private readonly CapabilityGuard $capabilities = new CapabilityGuard(),
		private readonly ?\Closure $type_resolver = null
	) {}

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_filter( 'wp_insert_post_data', array( $this, 'filter_post_data' ), 20, 2 );
	}

	/**
	 * `wp_insert_post_data`: Inhalt (geslasht) bereinigen.
	 *
	 * @param array<string, mixed> $data    Post-Daten (geslasht).
	 * @param array<mixed>         $postarr Übergebene Daten (`ID` bei Aktualisierung).
	 * @return array<string, mixed>
	 */
	public function filter_post_data( array $data, array $postarr = array() ): array {
		$raw = $data['post_content'] ?? null;
		if ( ! \is_string( $raw ) || ( ! \str_contains( $raw, 'wp:' . Registry::BLOCK_PREFIX ) && ! \str_contains( $raw, Rules::ATTRIBUTE ) ) ) {
			return $data;
		}

		$content   = \wp_unslash( $raw );
		$sanitized = $this->sanitize_content( $content, static fn (): string => self::stored_content( $data, $postarr ) );
		if ( $sanitized !== $content ) {
			$data['post_content'] = \wp_slash( $sanitized );
		}
		return $data;
	}

	/**
	 * Bereinigt einen Post-Content. Unveränderter Inhalt wird unverändert
	 * (byte-identisch) zurückgegeben.
	 *
	 * @param string        $content Inhalt mit Block-Kommentaren.
	 * @param \Closure|null $stored  Liefert den bisher gespeicherten Inhalt.
	 */
	public function sanitize_content( string $content, ?\Closure $stored = null ): string {
		$changed = false;
		$index   = null;
		// Erst lesen, wenn eine Berechtigung fehlt; dann nur einmal.
		$lookup = static function ( string $name, mixed $id ) use ( &$index, $stored ): array {
			$index ??= self::index_blocks( null !== $stored ? (string) $stored() : '' );
			return \is_string( $id ) ? ( $index[ $name . '|' . $id ] ?? array() ) : array();
		};
		$blocks = $this->walk( \parse_blocks( $content ), $changed, 0, $lookup );
		return $changed ? \serialize_blocks( $blocks ) : $content;
	}

	/**
	 * Bereinigt die Attribute eines Blocks.
	 *
	 * @param string               $name       Blockname.
	 * @param array<string, mixed> $attributes Attribute aus dem Block-Kommentar.
	 * @param \Closure|null        $lookup     Gespeicherte Attribute zu (Blockname, uniqueId).
	 * @return array<string, mixed>
	 */
	public function sanitize_attributes( string $name, array $attributes, ?\Closure $lookup = null ): array {
		$type = $this->resolve( $name );
		if ( null === $type ) {
			return $attributes;
		}

		$schema = $type['attributes'];
		$cf65   = \is_array( $type['supports']['cf65'] ?? null ) ? $type['supports']['cf65'] : array();

		// 1. Typ laut block.json.
		foreach ( $attributes as $key => $value ) {
			$definition = $schema[ $key ] ?? null;
			if ( \is_array( $definition ) && ! self::has_type( $value, $definition['type'] ?? null ) ) {
				unset( $attributes[ $key ] );
			}
		}

		// 2. uniqueId.
		if ( \array_key_exists( 'uniqueId', $attributes ) && null === Sanitizer::unique_id( $attributes['uniqueId'] ) ) {
			unset( $attributes['uniqueId'] );
		}

		// 3. Stilwerte.
		$styles = \is_array( $cf65['styles'] ?? null ) ? $cf65['styles'] : array();
		foreach ( $styles as $entry ) {
			if ( ! \is_array( $entry ) || ! \is_string( $entry['attr'] ?? null ) || ! \array_key_exists( $entry['attr'], $attributes ) ) {
				continue;
			}
			$attr  = $entry['attr'];
			$clean = self::sanitize_style( $entry, $attributes[ $attr ] );
			if ( null === $clean ) {
				unset( $attributes[ $attr ] );
			} else {
				$attributes[ $attr ] = $clean;
			}
		}

		// 4. URLs.
		$urls = \is_array( $cf65['urls'] ?? null ) ? $cf65['urls'] : array();
		foreach ( $urls as $attr => $kind ) {
			if ( ! \is_string( $attr ) || ! \array_key_exists( $attr, $attributes ) ) {
				continue;
			}
			$schemes = 'image' === $kind ? Sanitizer::IMAGE_SCHEMES : Sanitizer::LINK_SCHEMES;
			if ( null === Sanitizer::url( $attributes[ $attr ], $schemes ) ) {
				unset( $attributes[ $attr ] );
			}
		}

		// 5. Bindungen (Dynamic Content): nur deklarierte Attribute, Struktur geprüft.
		if ( \array_key_exists( 'dynamic', $attributes ) ) {
			$dynamic = self::sanitize_dynamic( $attributes['dynamic'], \is_array( $cf65['dynamic'] ?? null ) ? $cf65['dynamic'] : array() );
			if ( null === $dynamic ) {
				unset( $attributes['dynamic'] );
			} else {
				$attributes['dynamic'] = $dynamic;
			}
		}

		// 6. Erweiterte Optionen (Bewegung, Divider, Formen, Icon-Verläufe, eigenes CSS).
		foreach ( self::structured() as $attr => $sanitize ) {
			if ( ! \array_key_exists( $attr, $attributes ) ) {
				continue;
			}
			$clean = $sanitize( $attributes[ $attr ] );
			if ( null === $clean ) {
				unset( $attributes[ $attr ] );
			} else {
				$attributes[ $attr ] = $clean;
			}
		}

		// 7. Rechte.
		$capabilities = \is_array( $cf65['capabilities'] ?? null ) ? $cf65['capabilities'] : array();
		$id           = $attributes['uniqueId'] ?? null;
		$stored       = null !== $lookup ? static fn (): mixed => $lookup( $name, $id ) : null;
		return $this->capabilities->filter( $attributes, $capabilities, $stored );
	}

	/**
	 * Attribute mit eigener Prüfung (Attribut → Prüffunktion, null = entfernen).
	 *
	 * @return array<string, \Closure(mixed): mixed>
	 */
	private static function structured(): array {
		return array(
			Motion::ATTRIBUTE          => Motion::sanitize( ... ),
			Dividers::ATTRIBUTE        => Dividers::sanitize( ... ),
			BackgroundVideo::ATTRIBUTE => BackgroundVideo::sanitize( ... ),
			BorderAnimation::ATTRIBUTE => BorderAnimation::sanitize( ... ),
			Visibility::ATTRIBUTE      => Visibility::sanitize( ... ),
			'styleBlob'                => Shapes::blob_name( ... ),
			'iconGradient'             => IconStyle::gradient( ... ),
			'shapeGradient'            => IconStyle::gradient( ... ),
			'shapeType'                => IconStyle::shape( ... ),
			'shapeBlob'                => Shapes::blob_name( ... ),
			CustomCss::ATTRIBUTE       => CustomCss::sanitize( ... ),
			BlockStyles::ATTRIBUTE     => Sanitizer::unique_id( ... ),
		);
	}

	/**
	 * Bisher gespeicherter Inhalt des Beitrags. Revisionen und automatische
	 * Speicherungen gelten als Stand ihres Beitrags.
	 *
	 * @param array<string, mixed> $data    Post-Daten.
	 * @param array<mixed>         $postarr Übergebene Daten.
	 */
	private static function stored_content( array $data, array $postarr ): string {
		$id = 'revision' === ( $data['post_type'] ?? null ) ? ( $data['post_parent'] ?? 0 ) : ( $postarr['ID'] ?? 0 );
		$id = \is_numeric( $id ) ? (int) $id : 0;
		// 0 wäre für get_post() der aktuelle Beitrag der Seite.
		$post = $id > 0 ? \get_post( $id ) : null;
		return $post instanceof \WP_Post ? $post->post_content : '';
	}

	/**
	 * Attribute aller cf65-Blöcke eines Inhalts nach Blockname und uniqueId.
	 *
	 * @param string $content Inhalt.
	 * @return array<string, array<mixed>>
	 */
	private static function index_blocks( string $content ): array {
		$index = array();
		$queue = '' === $content ? array() : \parse_blocks( $content );
		while ( array() !== $queue ) {
			$block = \array_pop( $queue );
			$name  = $block['blockName'] ?? null;
			$id    = $block['attrs']['uniqueId'] ?? null;
			if ( \is_string( $name ) && \str_starts_with( $name, Registry::BLOCK_PREFIX ) && \is_string( $id ) ) {
				$index[ $name . '|' . $id ] = $block['attrs'];
			}
			foreach ( $block['innerBlocks'] ?? array() as $inner ) {
				$queue[] = $inner;
			}
		}
		return $index;
	}

	/**
	 * Geht rekursiv durch geparste Blöcke.
	 *
	 * @param array<mixed> $blocks  Blöcke aus parse_blocks().
	 * @param bool         $changed Wird auf true gesetzt, wenn sich etwas ändert.
	 * @param int          $depth   Aktuelle Tiefe.
	 * @param \Closure     $lookup  Gespeicherte Attribute zu (Blockname, uniqueId).
	 * @return array<mixed>
	 */
	private function walk( array $blocks, bool &$changed, int $depth, \Closure $lookup ): array {
		if ( $depth > self::MAX_DEPTH ) {
			return $blocks;
		}
		foreach ( $blocks as $index => $block ) {
			if ( ! \is_array( $block ) ) {
				continue;
			}
			$name  = $block['blockName'] ?? null;
			$attrs = \is_array( $block['attrs'] ?? null ) ? $block['attrs'] : array();
			/** @var array<string, mixed> $attrs */
			$clean = $attrs;
			if ( \is_string( $name ) && \str_starts_with( $name, Registry::BLOCK_PREFIX ) ) {
				$clean = $this->sanitize_attributes( $name, $clean, $lookup );
			}
			if ( \is_string( $name ) && \array_key_exists( Rules::ATTRIBUTE, $clean ) ) {
				$conditions = Rules::sanitize( $clean[ Rules::ATTRIBUTE ] );
				if ( null === $conditions ) {
					unset( $clean[ Rules::ATTRIBUTE ] );
				} else {
					$clean[ Rules::ATTRIBUTE ] = $conditions;
				}
			}
			if ( $clean !== $attrs ) {
				$block['attrs'] = $clean;
				$changed        = true;
			}
			if ( \is_array( $block['innerBlocks'] ?? null ) && array() !== $block['innerBlocks'] ) {
				$block['innerBlocks'] = $this->walk( $block['innerBlocks'], $changed, $depth + 1, $lookup );
			}
			$blocks[ $index ] = $block;
		}
		return $blocks;
	}

	/**
	 * Bereinigt einen Stilwert; responsive Werte nur mit bekannten Geräten.
	 *
	 * @param array<mixed> $entry Map-Eintrag.
	 * @param mixed        $value Rohwert.
	 * @return mixed Bereinigter Wert oder null (entfernen).
	 */
	private static function sanitize_style( array $entry, mixed $value ): mixed {
		if ( empty( $entry['responsive'] ) ) {
			return self::sanitize_value( $entry, $value );
		}
		if ( ! \is_array( $value ) || ( array() !== $value && \array_is_list( $value ) ) ) {
			return null;
		}
		$clean = array();
		foreach ( \array_keys( CssGenerator::DEVICES ) as $device ) {
			if ( ! \array_key_exists( $device, $value ) ) {
				continue;
			}
			$device_value = self::sanitize_value( $entry, $value[ $device ] );
			if ( null !== $device_value ) {
				$clean[ $device ] = $device_value;
			}
		}
		return array() === $clean ? null : $clean;
	}

	/**
	 * Bereinigt das Attribut `dynamic` gegen `supports.cf65.dynamic`.
	 *
	 * @param mixed        $value Rohwert.
	 * @param array<mixed> $specs Bindbare Attribute.
	 * @return array<string, array<string, mixed>>|null Null = entfernen.
	 */
	private static function sanitize_dynamic( mixed $value, array $specs ): ?array {
		if ( ! \is_array( $value ) ) {
			return null;
		}
		$clean = array();
		foreach ( $value as $attr => $raw ) {
			if ( ! \is_string( $attr ) || ! \is_array( $specs[ $attr ] ?? null ) ) {
				continue;
			}
			$binding = Binding::from_array( $raw );
			if ( null !== $binding ) {
				$clean[ $attr ] = $binding->to_array();
			}
		}
		return array() === $clean ? null : $clean;
	}

	/**
	 * Wert nach Typ des Map-Eintrags.
	 *
	 * @param array<mixed> $entry Map-Eintrag.
	 * @param mixed        $value Rohwert.
	 * @return string|array{url: string, id?: int}|null
	 */
	private static function sanitize_value( array $entry, mixed $value ): string|array|null {
		return match ( $entry['type'] ?? null ) {
			'color'  => Sanitizer::color( $value ),
			'length' => Sanitizer::length( $value ),
			'angle'  => Sanitizer::angle( $value ),
			'shadow' => Sanitizer::shadow( $value ),
			'filter' => Sanitizer::filter( $value ),
			'font'   => Sanitizer::font( $value ),
			'number' => Sanitizer::number( $value ),
			'enum'   => Sanitizer::enum( $value, \is_array( $entry['values'] ?? null ) ? $entry['values'] : array() ),
			// Bilder bleiben Objekte ({ url, id? }), werden aber normalisiert.
			'image'  => Sanitizer::image( $value ),
			default  => null,
		};
	}

	/**
	 * Prüft einen Wert gegen den block.json-Typ (unbekannte Typen: ok).
	 *
	 * @param mixed $value Wert.
	 * @param mixed $type  Typ aus block.json.
	 */
	private static function has_type( mixed $value, mixed $type ): bool {
		return match ( $type ) {
			'string'  => \is_string( $value ),
			'number'  => \is_int( $value ) || \is_float( $value ),
			'integer' => \is_int( $value ),
			'boolean' => \is_bool( $value ),
			'object'  => \is_array( $value ) && ( array() === $value || ! \array_is_list( $value ) ),
			'array'   => \is_array( $value ) && \array_is_list( $value ),
			default   => true,
		};
	}

	/**
	 * Attribut-Schema und Supports eines Blocktyps.
	 *
	 * @param string $name Blockname.
	 * @return array{attributes: array<mixed>, supports: array<mixed>}|null
	 */
	private function resolve( string $name ): ?array {
		if ( null !== $this->type_resolver ) {
			$type = ( $this->type_resolver )( $name );
			return \is_array( $type ) ? array(
				'attributes' => \is_array( $type['attributes'] ?? null ) ? $type['attributes'] : array(),
				'supports'   => \is_array( $type['supports'] ?? null ) ? $type['supports'] : array(),
			) : null;
		}
		$type = \WP_Block_Type_Registry::get_instance()->get_registered( $name );
		if ( null === $type ) {
			return null;
		}
		return array(
			'attributes' => \is_array( $type->attributes ) ? $type->attributes : array(),
			'supports'   => \is_array( $type->supports ) ? $type->supports : array(),
		);
	}
}
