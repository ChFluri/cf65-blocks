<?php
/**
 * Provider „Meta“: registrierte Meta-Felder von Beiträgen und Begriffen
 * (UMSETZPLAN Kap. 3.4).
 *
 * Nur Meta, die mit `register_post_meta()` bzw. `register_term_meta()` und
 * `show_in_rest` registriert ist; geschützte Meta (`_…`,
 * `is_protected_meta`) ist ausgeschlossen (Kap. 7.3).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Dynamic\Providers;

use Cf65\Blocks\Dynamic\Field;
use Cf65\Blocks\Dynamic\ObjectRef;

/**
 * Skalare, öffentliche Meta als Text.
 */
final class PostMetaProvider implements ProviderInterface {

	public const ID = 'meta';

	private const SCALAR_TYPES = array( 'string', 'integer', 'number' );

	/**
	 * Felder je Objekttyp und Post-Typ/Taxonomie (Request-Cache).
	 *
	 * @var array<string, list<Field>>
	 */
	private array $fields = array();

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
		return \__( 'Meta', 'cf65-blocks' );
	}

	/**
	 * {@inheritDoc}
	 */
	public function is_available(): bool {
		return true;
	}

	/**
	 * {@inheritDoc}
	 *
	 * @param ObjectRef $ref Objekt.
	 * @return list<Field>
	 */
	public function fields( ObjectRef $ref ): array {
		$meta_type = self::meta_type( $ref );
		if ( null === $meta_type ) {
			return array();
		}
		$subtypes  = 'term' === $meta_type ? Taxonomies::of( $ref ) : array( PostTypes::of( $ref ) );
		$cache_key = $meta_type . ':' . \implode( ',', $subtypes );
		if ( isset( $this->fields[ $cache_key ] ) ) {
			return $this->fields[ $cache_key ];
		}

		$keys = \get_registered_meta_keys( $meta_type );
		foreach ( $subtypes as $subtype ) {
			if ( '' !== $subtype ) {
				$keys = \array_merge( $keys, \get_registered_meta_keys( $meta_type, $subtype ) );
			}
		}

		$fields = array();
		foreach ( $keys as $key => $args ) {
			if ( ! \is_string( $key ) || ! \is_array( $args ) || ! self::is_public( $key, $args, $meta_type ) ) {
				continue;
			}
			$label    = \is_string( $args['description'] ?? null ) && '' !== $args['description'] ? $args['description'] : $key;
			$fields[] = new Field( $key, $label, Field::TYPE_TEXT );
		}
		\usort( $fields, static fn ( Field $a, Field $b ): int => \strnatcasecmp( $a->label, $b->label ) );

		$this->fields[ $cache_key ] = $fields;
		return $fields;
	}

	/**
	 * {@inheritDoc}
	 *
	 * @param ObjectRef                            $ref   Objekt.
	 * @param Field                                $field Feld.
	 * @param array<string, string|int|float|bool> $args  Optionen.
	 */
	public function value( ObjectRef $ref, Field $field, array $args ): mixed {
		$meta_type = self::meta_type( $ref );
		if ( null === $meta_type ) {
			return null;
		}
		$value = \get_metadata( $meta_type, $ref->id, $field->name, true );
		return \is_scalar( $value ) ? $value : null;
	}

	/**
	 * Meta-Typ von WordPress (`post`, `term`) oder null.
	 *
	 * @param ObjectRef $ref Objekt.
	 */
	private static function meta_type( ObjectRef $ref ): ?string {
		return match ( $ref->type ) {
			ObjectRef::TYPE_POST => 'post',
			ObjectRef::TYPE_TERM => 'term',
			default              => null,
		};
	}

	/**
	 * Öffentlich: skalar, einzeln, in REST sichtbar, nicht geschützt.
	 *
	 * @param string       $key       Meta-Schlüssel.
	 * @param array<mixed> $args      Registrierung.
	 * @param string       $meta_type Meta-Typ.
	 */
	private static function is_public( string $key, array $args, string $meta_type ): bool {
		if ( 1 !== \preg_match( '/^[A-Za-z0-9][A-Za-z0-9_.\-]{0,63}$/D', $key ) || \is_protected_meta( $key, $meta_type ) ) {
			return false;
		}
		return ! empty( $args['show_in_rest'] )
			&& ! empty( $args['single'] )
			&& \in_array( $args['type'] ?? 'string', self::SCALAR_TYPES, true );
	}
}
