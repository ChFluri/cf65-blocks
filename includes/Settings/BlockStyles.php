<?php
/**
 * Block-Stile (UMSETZPLAN Kap. 5, E18): gespeicherte Stilwerte pro Blocktyp.
 *
 * Ein Block verweist mit dem Attribut `cf65Style` auf einen Stil. Dessen
 * Werte werden erst beim Erzeugen des CSS eingemischt ({@see self::merge()}),
 * eigene Werte am Block haben Vorrang. Änderungen am Stil wirken deshalb
 * überall, ohne Beiträge neu zu speichern.
 *
 * Ein Stil enthält nur Attribute aus der Style-Map des Blocks, ohne Bilder
 * (Inhalt) und ohne Transform (braucht Klassen am Block).
 * Spiegel: src/block-styles/attributes.js (tests/fixtures/styles/merge.json).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Settings;

use Cf65\Blocks\Blocks\Registry;
use Cf65\Blocks\Security\AttributeGuard;
use Cf65\Blocks\Security\Sanitizer;
use Cf65\Blocks\Styles\Panels;

/**
 * Speichert und wendet Block-Stile an.
 */
final class BlockStyles {

	public const OPTION = 'cf65_blocks_styles';

	public const ATTRIBUTE = 'cf65Style';

	/** Stile wirken auf der ganzen Website: gleiche Berechtigung wie das Theme. */
	public const CAPABILITY = 'edit_theme_options';

	private const MAX_STYLES = 200;

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_action( 'rest_api_init', array( $this, 'register_routes' ) );
		\add_action( 'enqueue_block_editor_assets', array( $this, 'editor_data' ), 20 );
	}

	/**
	 * Alle Stile nach ID.
	 *
	 * @return array<string, array{id: string, block: string, name: string, attributes: array<string, mixed>}>
	 */
	public static function all(): array {
		$styles = array();
		$raw    = \get_option( self::OPTION, array() );
		foreach ( \is_array( $raw ) ? $raw : array() as $style ) {
			$id = \is_array( $style ) ? Sanitizer::unique_id( $style['id'] ?? null ) : null;
			if ( null !== $id && \is_string( $style['block'] ?? null ) && \is_string( $style['name'] ?? null ) && \is_array( $style['attributes'] ?? null ) ) {
				$styles[ 's' . $id ] = array(
					'id'         => $id,
					'block'      => $style['block'],
					'name'       => $style['name'],
					'attributes' => $style['attributes'],
				);
			}
		}
		return $styles;
	}

	/**
	 * Attribute eines Blocks inkl. der Werte seines Stils.
	 *
	 * @param array<string, mixed> $attributes Attribute des Blocks.
	 * @return array<string, mixed>
	 */
	public static function merge( array $attributes ): array {
		$id = Sanitizer::unique_id( $attributes[ self::ATTRIBUTE ] ?? null );
		if ( null === $id ) {
			return $attributes;
		}
		return self::merge_values( $attributes, self::all()[ 's' . $id ]['attributes'] ?? array() );
	}

	/**
	 * Mischt Stilwerte ein; der Block gewinnt, bei Werten pro Gerät einzeln.
	 *
	 * @param array<string, mixed> $attributes Attribute des Blocks.
	 * @param array<string, mixed> $style      Werte des Stils.
	 * @return array<string, mixed>
	 */
	public static function merge_values( array $attributes, array $style ): array {
		foreach ( $style as $attr => $value ) {
			$own = $attributes[ $attr ] ?? null;
			if ( null === $own ) {
				$attributes[ $attr ] = $value;
			} elseif ( \is_array( $own ) && \is_array( $value ) ) {
				$attributes[ $attr ] = \array_merge( $value, $own );
			}
		}
		return $attributes;
	}

	/**
	 * Attribute, die ein Stil enthalten darf.
	 *
	 * @param array<mixed> $map Style-Map (`supports.cf65.styles`).
	 * @return list<string>
	 */
	public static function style_attributes( array $map ): array {
		$panels   = Panels::definitions();
		$excluded = (array) ( $panels['transform']['attributes'] ?? array() ) + (array) ( $panels['overlay']['attributes'] ?? array() );
		$names    = array();
		foreach ( $map as $entry ) {
			$attr = \is_array( $entry ) ? ( $entry['attr'] ?? null ) : null;
			if ( \is_string( $attr ) && 'image' !== ( $entry['type'] ?? null ) && ! \array_key_exists( $attr, $excluded ) ) {
				$names[ $attr ] = true;
			}
		}
		return \array_keys( $names );
	}

	/**
	 * Stile für den Editor.
	 */
	public function editor_data(): void {
		$data = array(
			'styles'    => \array_map( self::for_json( ... ), \array_values( self::all() ) ),
			'canManage' => \current_user_can( self::CAPABILITY ),
		);
		\wp_add_inline_script(
			'cf65-blocks-editor',
			'window.cf65BlocksStyles = ' . \wp_json_encode( $data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES ) . ';',
			'before'
		);
	}

	/**
	 * REST-Routen (nur Schreiben; gelesen wird über den Editor).
	 */
	public function register_routes(): void {
		$permission = static fn (): bool => \current_user_can( self::CAPABILITY );
		$name       = array(
			'type'              => 'string',
			'minLength'         => 1,
			'maxLength'         => 60,
			'sanitize_callback' => 'sanitize_text_field',
			'validate_callback' => 'rest_validate_request_arg',
		);
		\register_rest_route(
			'cf65-blocks/v1',
			'/block-styles',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'create' ),
				'permission_callback' => $permission,
				'args'                => array(
					'block'      => array(
						'type'     => 'string',
						'required' => true,
					),
					'name'       => array( 'required' => true ) + $name,
					'attributes' => array(
						'type'     => 'object',
						'required' => true,
					),
				),
			)
		);
		\register_rest_route(
			'cf65-blocks/v1',
			'/block-styles/(?P<id>[a-z0-9]{4,16})',
			array(
				array(
					'methods'             => 'POST',
					'callback'            => array( $this, 'update' ),
					'permission_callback' => $permission,
					'args'                => array(
						'name'       => $name,
						'attributes' => array( 'type' => 'object' ),
					),
				),
				array(
					'methods'             => 'DELETE',
					'callback'            => array( $this, 'delete' ),
					'permission_callback' => $permission,
				),
			)
		);
	}

	/**
	 * Neuer Stil.
	 *
	 * @param \WP_REST_Request $request Anfrage.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	public function create( \WP_REST_Request $request ): \WP_REST_Response|\WP_Error {
		$block  = $request->get_param( 'block' );
		$styles = self::all();
		if ( \count( $styles ) >= self::MAX_STYLES ) {
			return new \WP_Error( 'cf65_too_many', \__( 'Es gibt bereits zu viele Stile.', 'cf65-blocks' ), array( 'status' => 400 ) );
		}
		$attributes = \is_string( $block ) ? self::sanitize( $block, $request->get_param( 'attributes' ) ) : array();
		if ( ! \is_string( $block ) || array() === $attributes ) {
			return new \WP_Error( 'cf65_empty', \__( 'Der Block hat keine Stil-Einstellungen, die sich speichern lassen.', 'cf65-blocks' ), array( 'status' => 400 ) );
		}
		$id    = \bin2hex( \random_bytes( 4 ) );
		$style = array(
			'id'         => $id,
			'block'      => $block,
			'name'       => (string) $request->get_param( 'name' ),
			'attributes' => $attributes,
		);

		$styles[ 's' . $id ] = $style;
		self::save( $styles );
		return new \WP_REST_Response( self::for_json( $style ), 201 );
	}

	/**
	 * Stil ändern (Name und/oder Werte).
	 *
	 * @param \WP_REST_Request $request Anfrage.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	public function update( \WP_REST_Request $request ): \WP_REST_Response|\WP_Error {
		$styles = self::all();
		$key    = 's' . $request->get_param( 'id' );
		if ( ! isset( $styles[ $key ] ) ) {
			return self::not_found();
		}
		if ( $request->has_param( 'name' ) ) {
			$styles[ $key ]['name'] = (string) $request->get_param( 'name' );
		}
		if ( $request->has_param( 'attributes' ) ) {
			$styles[ $key ]['attributes'] = self::sanitize( $styles[ $key ]['block'], $request->get_param( 'attributes' ) );
		}
		self::save( $styles );
		return new \WP_REST_Response( self::for_json( $styles[ $key ] ) );
	}

	/**
	 * Stil löschen. Blöcke behalten den (wirkungslosen) Verweis.
	 *
	 * @param \WP_REST_Request $request Anfrage.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	public function delete( \WP_REST_Request $request ): \WP_REST_Response|\WP_Error {
		$styles = self::all();
		$key    = 's' . $request->get_param( 'id' );
		if ( ! isset( $styles[ $key ] ) ) {
			return self::not_found();
		}
		unset( $styles[ $key ] );
		self::save( $styles );
		return new \WP_REST_Response( array( 'deleted' => true ) );
	}

	/**
	 * Alle Stile für den Export.
	 *
	 * @return list<array<string, mixed>>
	 */
	public static function export(): array {
		return \array_map( self::for_json( ... ), \array_values( self::all() ) );
	}

	/**
	 * Stile aus einem Export, neu geprüft: nur registrierte cf65-Blöcke,
	 * nur erlaubte Werte. Stile ohne gültige Werte entfallen. IDs bleiben,
	 * damit Blöcke mit diesen Stilen weiter funktionieren.
	 *
	 * @param mixed $value Rohwert (Liste).
	 * @return array<string, array{id: string, block: string, name: string, attributes: array<string, mixed>}>
	 */
	public static function from_export( mixed $value ): array {
		$styles = array();
		foreach ( \is_array( $value ) ? $value : array() as $style ) {
			if ( \count( $styles ) >= self::MAX_STYLES ) {
				break;
			}
			$id    = \is_array( $style ) ? Sanitizer::unique_id( $style['id'] ?? null ) : null;
			$block = \is_array( $style ) && \is_string( $style['block'] ?? null ) ? $style['block'] : '';
			$name  = \is_array( $style ) && \is_string( $style['name'] ?? null ) ? \mb_substr( \trim( \sanitize_text_field( $style['name'] ) ), 0, 60 ) : '';
			if ( null === $id || '' === $name || isset( $styles[ 's' . $id ] ) ) {
				continue;
			}
			$attributes = self::sanitize( $block, $style['attributes'] ?? null );
			if ( array() !== $attributes ) {
				$styles[ 's' . $id ] = array(
					'id'         => $id,
					'block'      => $block,
					'name'       => $name,
					'attributes' => $attributes,
				);
			}
		}
		return $styles;
	}

	/**
	 * Ersetzt alle Stile.
	 *
	 * @param array<string, array<string, mixed>> $styles Geprüfte Stile.
	 */
	public static function replace( array $styles ): void {
		self::save( $styles );
	}

	/**
	 * Nur erlaubte Attribute mit gültigen Werten.
	 *
	 * @param string $block      Blockname.
	 * @param mixed  $attributes Rohwerte.
	 * @return array<string, mixed>
	 */
	private static function sanitize( string $block, mixed $attributes ): array {
		$type = \str_starts_with( $block, Registry::BLOCK_PREFIX ) ? \WP_Block_Type_Registry::get_instance()->get_registered( $block ) : null;
		$cf65 = null !== $type && \is_array( $type->supports ) ? ( $type->supports['cf65'] ?? null ) : null;
		$map  = \is_array( $cf65 ) && \is_array( $cf65['styles'] ?? null ) ? $cf65['styles'] : array();
		if ( ! \is_array( $attributes ) ) {
			return array();
		}
		/** @var array<string, mixed> $allowed */
		$allowed = \array_intersect_key( $attributes, \array_flip( self::style_attributes( $map ) ) );
		return ( new AttributeGuard() )->sanitize_attributes( $block, $allowed );
	}

	/**
	 * Speichert alle Stile.
	 *
	 * @param array<string, array<string, mixed>> $styles Stile.
	 */
	private static function save( array $styles ): void {
		\update_option( self::OPTION, \array_values( $styles ) );
	}

	/**
	 * Leere Werte als JSON-Objekt statt Liste.
	 *
	 * @param array{id: string, block: string, name: string, attributes: array<string, mixed>} $style Stil.
	 * @return array<string, mixed>
	 */
	private static function for_json( array $style ): array {
		return array( 'attributes' => (object) $style['attributes'] ) + $style;
	}

	/**
	 * Fehler 404.
	 */
	private static function not_found(): \WP_Error {
		return new \WP_Error( 'cf65_not_found', \__( 'Diesen Stil gibt es nicht mehr.', 'cf65-blocks' ), array( 'status' => 404 ) );
	}
}
