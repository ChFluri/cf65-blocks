<?php
/**
 * Provider „WordPress“: Standardfelder eines Beitrags oder Begriffs.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Dynamic\Providers;

use Cf65\Blocks\Dynamic\Field;
use Cf65\Blocks\Dynamic\ObjectRef;

/**
 * Beitrag: Titel, Auszug, Datum, Link, Beitragsbild.
 * Begriff: Name, Beschreibung, Link, Anzahl Beiträge.
 */
final class CoreProvider implements ProviderInterface {

	public const ID = 'core';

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
		return \__( 'WordPress', 'cf65-blocks' );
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
		if ( ObjectRef::TYPE_TERM === $ref->type ) {
			return array(
				new Field( 'name', \__( 'Name', 'cf65-blocks' ), Field::TYPE_TEXT ),
				new Field( 'description', \__( 'Beschreibung', 'cf65-blocks' ), Field::TYPE_TEXT ),
				new Field( 'link', \__( 'Link zum Archiv', 'cf65-blocks' ), Field::TYPE_URL ),
				new Field( 'count', \__( 'Anzahl Beiträge', 'cf65-blocks' ), Field::TYPE_TEXT ),
			);
		}
		if ( ObjectRef::TYPE_POST !== $ref->type ) {
			return array();
		}
		return array(
			new Field( 'title', \__( 'Titel', 'cf65-blocks' ), Field::TYPE_TEXT ),
			new Field( 'excerpt', \__( 'Auszug', 'cf65-blocks' ), Field::TYPE_TEXT ),
			new Field( 'date', \__( 'Datum', 'cf65-blocks' ), Field::TYPE_TEXT ),
			new Field( 'permalink', \__( 'Link zum Beitrag', 'cf65-blocks' ), Field::TYPE_URL ),
			new Field( 'featured_image', \__( 'Beitragsbild', 'cf65-blocks' ), Field::TYPE_IMAGE ),
		);
	}

	/**
	 * {@inheritDoc}
	 *
	 * @param ObjectRef                            $ref Objekt.
	 * @param Field                                $field  Feld.
	 * @param array<string, string|int|float|bool> $args   Optionen.
	 */
	public function value( ObjectRef $ref, Field $field, array $args ): mixed {
		if ( ObjectRef::TYPE_TERM === $ref->type ) {
			return self::term_value( $ref->id, $field->name );
		}
		$id = $ref->id;
		return match ( $field->name ) {
			'title'          => \get_the_title( $id ),
			'excerpt'        => \get_the_excerpt( $id ),
			'date'           => \get_the_date( '', $id ),
			'permalink'      => \get_permalink( $id ),
			'featured_image' => \get_post_thumbnail_id( $id ),
			default          => null,
		};
	}

	/**
	 * Wert eines Begriff-Feldes.
	 *
	 * @param int    $id   Term-ID.
	 * @param string $name Feld.
	 */
	private static function term_value( int $id, string $name ): mixed {
		$term = \get_term( $id );
		if ( ! $term instanceof \WP_Term ) {
			return null;
		}
		if ( 'link' === $name ) {
			$link = \get_term_link( $term );
			return \is_string( $link ) ? $link : null;
		}
		return match ( $name ) {
			'name'        => $term->name,
			'description' => $term->description,
			'count'       => (string) $term->count,
			default       => null,
		};
	}
}
