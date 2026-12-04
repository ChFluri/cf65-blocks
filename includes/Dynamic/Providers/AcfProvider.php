<?php
/**
 * Provider „ACF“ (Advanced Custom Fields, UMSETZPLAN Kap. 3.4).
 *
 * Feldliste aus den Feldgruppen, deren Location-Regeln zum Post-Typ bzw.
 * zur Taxonomie passen.
 * Die Bindung speichert den Feldnamen; beim Lesen wird nur ein Feld aus
 * dieser Liste akzeptiert. Repeater, Flexible Content und Gruppen folgen
 * mit dem Repeater-Loop-Block.
 *
 * Relationen (Beitrag, Relation, Seitenlink) geben nur Beiträge aus, die
 * der Betrachter sehen darf ({@see ObjectPolicy}).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Dynamic\Providers;

use Cf65\Blocks\Dynamic\Field;
use Cf65\Blocks\Dynamic\ObjectPolicy;
use Cf65\Blocks\Dynamic\ObjectRef;

/**
 * ACF-Felder an Beiträgen und Begriffen.
 */
final class AcfProvider implements ProviderInterface {

	public const ID = 'acf';

	/** ACF-Feldtyp → eigener Feldtyp. */
	private const TYPES = array(
		'text'             => Field::TYPE_TEXT,
		'textarea'         => Field::TYPE_TEXT,
		'number'           => Field::TYPE_TEXT,
		'range'            => Field::TYPE_TEXT,
		'email'            => Field::TYPE_TEXT,
		'wysiwyg'          => Field::TYPE_TEXT,
		'select'           => Field::TYPE_TEXT,
		'checkbox'         => Field::TYPE_TEXT,
		'radio'            => Field::TYPE_TEXT,
		'button_group'     => Field::TYPE_TEXT,
		'true_false'       => Field::TYPE_TEXT,
		'date_picker'      => Field::TYPE_TEXT,
		'date_time_picker' => Field::TYPE_TEXT,
		'time_picker'      => Field::TYPE_TEXT,
		'color_picker'     => Field::TYPE_TEXT,
		'post_object'      => Field::TYPE_TEXT,
		'relationship'     => Field::TYPE_TEXT,
		'url'              => Field::TYPE_URL,
		'link'             => Field::TYPE_URL,
		'page_link'        => Field::TYPE_URL,
		'image'            => Field::TYPE_IMAGE,
	);

	private const RELATION_TYPES = array( 'post_object', 'relationship' );

	/** Maximale Anzahl Einträge, die aus Mehrfachwerten ausgegeben werden. */
	private const MAX_ITEMS = 50;

	/**
	 * Felder je Objekttyp und Post-Typ/Taxonomie (Request-Cache).
	 *
	 * @var array<string, list<Field>>
	 */
	private array $fields = array();

	/**
	 * ACF-Feldtyp je Feldname (Schlüssel wie bei `$fields`).
	 *
	 * @var array<string, array<string, string>>
	 */
	private array $acf_types = array();

	/**
	 * Konstruktor.
	 *
	 * @param ObjectPolicy $policy Sichtbarkeit verknüpfter Beiträge.
	 */
	public function __construct( private readonly ObjectPolicy $policy = new ObjectPolicy() ) {}

	/**
	 * {@inheritDoc}
	 */
	public function id(): string {
		return self::ID;
	}

	/**
	 * {@inheritDoc}
	 */
	public function label(): string {
		return \__( 'ACF', 'cf65-blocks' );
	}

	/**
	 * {@inheritDoc}
	 */
	public function is_available(): bool {
		return \function_exists( 'acf_get_field_groups' ) && \function_exists( 'acf_get_fields' ) && \function_exists( 'get_field' );
	}

	/**
	 * {@inheritDoc}
	 *
	 * @param ObjectRef $ref Objekt.
	 * @return list<Field>
	 */
	public function fields( ObjectRef $ref ): array {
		$key = self::cache_key( $ref );
		if ( null === $key ) {
			return array();
		}
		if ( isset( $this->fields[ $key ] ) ) {
			return $this->fields[ $key ];
		}

		$fields = array();
		$types  = array();
		foreach ( self::groups( $ref ) as $group ) {
			if ( ! \is_array( $group ) ) {
				continue;
			}
			$group_title = \is_string( $group['title'] ?? null ) ? $group['title'] : '';
			$acf_fields  = \acf_get_fields( $group );
			foreach ( \is_array( $acf_fields ) ? $acf_fields : array() as $acf_field ) {
				$field = self::field( $acf_field, $group_title );
				if ( null === $field || isset( $types[ $field->name ] ) ) {
					continue;
				}
				$fields[]              = $field;
				$types[ $field->name ] = (string) $acf_field['type'];
			}
		}

		$this->fields[ $key ]    = $fields;
		$this->acf_types[ $key ] = $types;
		return $fields;
	}

	/**
	 * Cache-Schlüssel oder null (Objekttyp nicht unterstützt).
	 *
	 * @param ObjectRef $ref Objekt.
	 */
	private static function cache_key( ObjectRef $ref ): ?string {
		return match ( $ref->type ) {
			ObjectRef::TYPE_POST => PostTypes::key( $ref ),
			ObjectRef::TYPE_TERM => Taxonomies::key( $ref ),
			default              => null,
		};
	}

	/**
	 * Feldgruppen, die für das Objekt gelten.
	 *
	 * @param ObjectRef $ref Objekt.
	 * @return list<mixed>
	 */
	private static function groups( ObjectRef $ref ): array {
		$filters = array();
		if ( ObjectRef::TYPE_TERM === $ref->type ) {
			foreach ( Taxonomies::of( $ref ) as $taxonomy ) {
				$filters[] = array( 'taxonomy' => $taxonomy );
			}
		} else {
			foreach ( PostTypes::all( $ref ) as $post_type ) {
				$filters[] = array( 'post_type' => $post_type );
			}
		}

		// Gruppen mehrerer Typen nur einmal (Schlüssel `key`).
		$groups = array();
		foreach ( $filters as $filter ) {
			$found = \acf_get_field_groups( $filter );
			foreach ( \is_array( $found ) ? $found : array() as $group ) {
				$id = \is_array( $group ) && \is_string( $group['key'] ?? null ) ? $group['key'] : null;
				if ( null === $id ) {
					$groups[] = $group;
				} elseif ( ! isset( $groups[ $id ] ) ) {
					$groups[ $id ] = $group;
				}
			}
		}
		return \array_values( $groups );
	}

	/**
	 * ACF-Selektor des Objekts (`42` bzw. `term_7`).
	 *
	 * @param ObjectRef $ref Objekt.
	 */
	private static function selector( ObjectRef $ref ): int|string {
		return ObjectRef::TYPE_TERM === $ref->type ? 'term_' . $ref->id : $ref->id;
	}

	/**
	 * {@inheritDoc}
	 *
	 * @param ObjectRef                            $ref   Objekt.
	 * @param Field                                $field Feld aus {@see self::fields()}.
	 * @param array<string, string|int|float|bool> $args  Optionen.
	 */
	public function value( ObjectRef $ref, Field $field, array $args ): mixed {
		$key = self::cache_key( $ref );
		if ( null === $key ) {
			return null;
		}
		if ( ! isset( $this->acf_types[ $key ] ) ) {
			$this->fields( $ref );
		}
		$acf_type = $this->acf_types[ $key ][ $field->name ] ?? null;
		if ( null === $acf_type ) {
			return null;
		}
		$selector = self::selector( $ref );

		// Rohwert für Vergleiche (Conditional Display): unformatiert,
		// Wahr/Falsch als `1`/`0`. Relationen und Links wie gewohnt.
		$raw = true === ( $args['raw'] ?? null );
		if ( $raw && 'true_false' === $acf_type ) {
			return \get_field( $field->name, $selector, false ) ? '1' : '0';
		}

		return match ( true ) {
			'image' === $acf_type        => \get_field( $field->name, $selector, false ),
			'url' === $acf_type          => \get_field( $field->name, $selector, false ),
			'link' === $acf_type         => self::link_url( \get_field( $field->name, $selector, false ) ),
			'page_link' === $acf_type    => $this->first_permalink( \get_field( $field->name, $selector, false ) ),
			\in_array( $acf_type, self::RELATION_TYPES, true ) => $this->titles( \get_field( $field->name, $selector, false ) ),
			'true_false' === $acf_type   => \get_field( $field->name, $selector, false ) ? \__( 'Ja', 'cf65-blocks' ) : \__( 'Nein', 'cf65-blocks' ),
			default                      => self::scalar_text( \get_field( $field->name, $selector, ! $raw ) ),
		};
	}

	/**
	 * Felddefinition aus einem ACF-Feld.
	 *
	 * @param mixed  $acf_field   ACF-Feld.
	 * @param string $group_title Titel der Feldgruppe.
	 */
	private static function field( mixed $acf_field, string $group_title ): ?Field {
		if ( ! \is_array( $acf_field ) ) {
			return null;
		}
		$name = $acf_field['name'] ?? null;
		$type = $acf_field['type'] ?? null;
		if ( ! \is_string( $name ) || ! \is_string( $type ) || ! isset( self::TYPES[ $type ] ) ) {
			return null;
		}
		if ( 1 !== \preg_match( '/^[A-Za-z0-9][A-Za-z0-9_\-]{0,63}$/D', $name ) ) {
			return null;
		}
		$label = \is_string( $acf_field['label'] ?? null ) && '' !== $acf_field['label'] ? $acf_field['label'] : $name;
		if ( '' !== $group_title ) {
			$label = $group_title . ': ' . $label;
		}
		return new Field( $name, $label, self::TYPES[ $type ] );
	}

	/**
	 * Text aus formatierten Werten (Mehrfachauswahl → Liste).
	 *
	 * @param mixed $value Formatierter ACF-Wert.
	 */
	private static function scalar_text( mixed $value ): string|int|float|null {
		if ( \is_string( $value ) || \is_int( $value ) || \is_float( $value ) ) {
			return $value;
		}
		if ( \is_array( $value ) ) {
			$parts = array();
			foreach ( \array_slice( $value, 0, self::MAX_ITEMS ) as $item ) {
				if ( \is_array( $item ) ) {
					$item = $item['label'] ?? $item['value'] ?? null;
				}
				if ( \is_string( $item ) || \is_int( $item ) || \is_float( $item ) ) {
					$parts[] = (string) $item;
				}
			}
			return array() === $parts ? null : \implode( ', ', $parts );
		}
		return null;
	}

	/**
	 * URL aus einem Link-Feld (Array oder URL).
	 *
	 * @param mixed $value Rohwert.
	 */
	private static function link_url( mixed $value ): ?string {
		if ( \is_array( $value ) ) {
			$value = $value['url'] ?? null;
		}
		return \is_string( $value ) ? $value : null;
	}

	/**
	 * Permalink des ersten sichtbaren Beitrags (Seitenlink-Feld).
	 *
	 * @param mixed $value Post-ID(s) oder URL (Archive).
	 */
	private function first_permalink( mixed $value ): ?string {
		foreach ( self::ids( $value ) as $id ) {
			if ( $this->policy->can_read( new ObjectRef( ObjectRef::TYPE_POST, $id ) ) ) {
				$link = \get_permalink( $id );
				return \is_string( $link ) ? $link : null;
			}
		}
		return null;
	}

	/**
	 * Titel sichtbarer verknüpfter Beiträge, kommagetrennt.
	 *
	 * @param mixed $value Post-ID(s).
	 */
	private function titles( mixed $value ): ?string {
		$titles = array();
		foreach ( self::ids( $value ) as $id ) {
			if ( $this->policy->can_read( new ObjectRef( ObjectRef::TYPE_POST, $id ) ) ) {
				$titles[] = \get_the_title( $id );
			}
		}
		return array() === $titles ? null : \implode( ', ', $titles );
	}

	/**
	 * Positive Post-IDs aus einem Rohwert.
	 *
	 * @param mixed $value ID, numerischer String oder Liste davon.
	 * @return list<int>
	 */
	private static function ids( mixed $value ): array {
		$ids = array();
		foreach ( \array_slice( \is_array( $value ) ? $value : array( $value ), 0, self::MAX_ITEMS ) as $item ) {
			if ( $item instanceof \WP_Post ) {
				$item = $item->ID;
			}
			if ( \is_string( $item ) && 1 === \preg_match( '/^[1-9][0-9]{0,18}$/D', $item ) ) {
				$item = (int) $item;
			}
			if ( \is_int( $item ) && $item > 0 ) {
				$ids[] = $item;
			}
		}
		return $ids;
	}
}
