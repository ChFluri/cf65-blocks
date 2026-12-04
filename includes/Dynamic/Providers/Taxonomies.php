<?php
/**
 * Helfer: Taxonomien eines Begriff-Objekts.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Dynamic\Providers;

use Cf65\Blocks\Dynamic\ObjectRef;

/**
 * Ermittelt die Taxonomie aus `subtype` oder der Term-ID. Ohne beides (Feldliste
 * im Template-Editor) gelten alle öffentlichen Taxonomien.
 */
final class Taxonomies {

	/**
	 * Taxonomien des Objekts (leer, wenn kein Begriff).
	 *
	 * @param ObjectRef $ref Objekt.
	 * @return list<string>
	 */
	public static function of( ObjectRef $ref ): array {
		if ( ObjectRef::TYPE_TERM !== $ref->type ) {
			return array();
		}
		if ( '' !== $ref->subtype ) {
			return array( $ref->subtype );
		}
		if ( $ref->id > 0 ) {
			$term = \get_term( $ref->id );
			return $term instanceof \WP_Term ? array( $term->taxonomy ) : array();
		}
		$list = array();
		foreach ( \get_taxonomies( array( 'public' => true ) ) as $taxonomy ) {
			if ( \is_string( $taxonomy ) && 'post_format' !== $taxonomy && \is_taxonomy_viewable( $taxonomy ) ) {
				$list[] = $taxonomy;
			}
		}
		return $list;
	}

	/**
	 * Schlüssel für Request-Caches der Provider.
	 *
	 * @param ObjectRef $ref Objekt.
	 */
	public static function key( ObjectRef $ref ): string {
		return ObjectRef::TYPE_TERM . ':' . \implode( ',', self::of( $ref ) );
	}
}
