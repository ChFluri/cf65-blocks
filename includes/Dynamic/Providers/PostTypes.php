<?php
/**
 * Helfer: Post-Typ(en) eines Objekts.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Dynamic\Providers;

use Cf65\Blocks\Dynamic\ObjectRef;

/**
 * Ermittelt den Post-Typ aus `subtype` oder der Post-ID, für die Feldliste
 * im Template-Editor auch aus dem Template-Namen.
 */
final class PostTypes {

	/**
	 * Post-Typ oder '' (unbekannt).
	 *
	 * @param ObjectRef $ref Objekt.
	 */
	public static function of( ObjectRef $ref ): string {
		if ( ObjectRef::TYPE_POST !== $ref->type ) {
			return '';
		}
		if ( '' !== $ref->subtype ) {
			return $ref->subtype;
		}
		if ( $ref->id <= 0 ) {
			return '';
		}
		$type = \get_post_type( $ref->id );
		return \is_string( $type ) ? $type : '';
	}

	/**
	 * Post-Typen, deren Felder gelten: der bekannte Typ, sonst (Feldliste
	 * ohne Typ) alle öffentlichen Post-Typen ausser Anhängen.
	 *
	 * @param ObjectRef $ref Objekt.
	 * @return list<string>
	 */
	public static function all( ObjectRef $ref ): array {
		if ( ObjectRef::TYPE_POST !== $ref->type ) {
			return array();
		}
		$type = self::of( $ref );
		if ( '' !== $type ) {
			return array( $type );
		}
		$list = array();
		foreach ( \get_post_types( array( 'public' => true ) ) as $post_type ) {
			if ( \is_string( $post_type ) && 'attachment' !== $post_type && \is_post_type_viewable( $post_type ) ) {
				$list[] = $post_type;
			}
		}
		return $list;
	}

	/**
	 * Cache-Schlüssel für Provider.
	 *
	 * @param ObjectRef $ref Objekt.
	 */
	public static function key( ObjectRef $ref ): string {
		return ObjectRef::TYPE_POST . ':' . \implode( ',', self::all( $ref ) );
	}

	/**
	 * Post-Typ, den ein Template anzeigt ('' = unbekannt oder mehrere).
	 *
	 * `single` → `post`, `page`/`page-…` → `page`, `single-<typ>` und
	 * `single-<typ>-<slug>` → `<typ>`, `archive-<typ>` → `<typ>`.
	 *
	 * @param string $template Template-Slug.
	 */
	public static function from_template( string $template ): string {
		if ( 'single' === $template ) {
			return 'post';
		}
		if ( 'page' === $template || \str_starts_with( $template, 'page-' ) ) {
			return 'page';
		}
		foreach ( array( 'single-', 'archive-' ) as $prefix ) {
			if ( ! \str_starts_with( $template, $prefix ) ) {
				continue;
			}
			$rest = \substr( $template, \strlen( $prefix ) );
			$best = '';
			foreach ( \get_post_types( array( 'public' => true ) ) as $post_type ) {
				if ( ! \is_string( $post_type ) || \strlen( $post_type ) <= \strlen( $best ) ) {
					continue;
				}
				if ( $rest === $post_type || ( 'single-' === $prefix && \str_starts_with( $rest, $post_type . '-' ) ) ) {
					$best = $post_type;
				}
			}
			return $best;
		}
		return '';
	}
}
