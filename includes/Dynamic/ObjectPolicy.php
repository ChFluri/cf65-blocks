<?php
/**
 * Darf aus diesem Objekt gelesen werden? (UMSETZPLAN Kap. 3.7 und 7.3)
 *
 * Eine Regel für Frontend und Editor-Vorschau: Ein Wert wird nur
 * ausgegeben, wenn das Objekt öffentlich sichtbar ist (Beitrag veröffentlicht
 * und ohne Passwortschutz, Begriff einer öffentlichen Taxonomie) oder der
 * aktuelle Benutzer es bearbeiten darf. So kann
 * niemand Felder privater Entwürfe in eine öffentliche Seite binden, und die
 * Vorschau zeigt nie mehr, als das Frontend diesem Benutzer zeigen würde.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Dynamic;

/**
 * Objektprüfung.
 */
final class ObjectPolicy {

	/**
	 * Ob Werte des Objekts ausgegeben werden dürfen.
	 *
	 * @param ObjectRef $ref Objekt.
	 */
	public function can_read( ObjectRef $ref ): bool {
		if ( $ref->id <= 0 ) {
			return false;
		}
		if ( ObjectRef::TYPE_TERM === $ref->type ) {
			return self::can_read_term( $ref->id );
		}
		if ( ObjectRef::TYPE_POST !== $ref->type ) {
			return false;
		}
		$post = \get_post( $ref->id );
		if ( ! $post instanceof \WP_Post ) {
			return false;
		}
		if ( \current_user_can( 'edit_post', $post->ID ) ) {
			return true;
		}
		if ( \post_password_required( $post ) ) {
			return false;
		}
		return \is_post_publicly_viewable( $post );
	}

	/**
	 * Begriff: Taxonomie öffentlich sichtbar oder Begriff bearbeitbar.
	 *
	 * @param int $id Term-ID.
	 */
	private static function can_read_term( int $id ): bool {
		$term = \get_term( $id );
		if ( ! $term instanceof \WP_Term ) {
			return false;
		}
		if ( \current_user_can( 'edit_term', $term->term_id ) ) {
			return true;
		}
		return \is_taxonomy_viewable( $term->taxonomy );
	}
}
