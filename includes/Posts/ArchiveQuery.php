<?php
/**
 * Posts-Block mit „Beiträge des aktuellen Archivs“ (Attribut `inheritQuery`).
 *
 * Auf Archivseiten (Kategorie, Schlagwort, Taxonomie, Autor, Datum,
 * Beitragsseite, Suche) übernimmt der Block die Hauptabfrage von WordPress,
 * z. B. in einem Blocksy Content Block vom Typ „Archive“ oder in einem
 * Archiv-Template des Website-Editors. Anderswo (Einzelansicht, Seite,
 * Editor-Vorschau) gilt eine einfache eigene Abfrage
 * ({@see QueryBuilder::without_filters()}).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Posts;

/**
 * Hauptabfrage des Archivs.
 */
final class ArchiveQuery {

	/**
	 * Hauptabfrage, wenn der Block sie übernehmen soll und eine Archivseite
	 * angezeigt wird; sonst null.
	 *
	 * @param array<mixed> $attributes Attribute.
	 */
	public static function main( array $attributes ): ?\WP_Query {
		if ( true !== ( $attributes['inheritQuery'] ?? null ) ) {
			return null;
		}
		if ( \function_exists( 'wp_is_serving_rest_request' ) && \wp_is_serving_rest_request() ) {
			return null;
		}
		$query = $GLOBALS['wp_the_query'] ?? null;
		if ( ! $query instanceof \WP_Query || $query->is_singular() ) {
			return null;
		}
		return $query->is_archive() || $query->is_home() || $query->is_search() ? $query : null;
	}

	/**
	 * Beiträge der Hauptabfrage – wie bei der eigenen Abfrage nur
	 * veröffentlichte ohne Passwort.
	 *
	 * @param \WP_Query $query Hauptabfrage.
	 * @return list<\WP_Post>
	 */
	public static function posts( \WP_Query $query ): array {
		return \array_values(
			\array_filter(
				(array) $query->posts,
				static fn ( mixed $post ): bool => $post instanceof \WP_Post && 'publish' === $post->post_status && '' === $post->post_password
			)
		);
	}

	/**
	 * Aktuelle Seite und Anzahl Seiten des Archivs.
	 *
	 * @param \WP_Query $query Hauptabfrage.
	 * @return array{0: int, 1: int}
	 */
	public static function pages( \WP_Query $query ): array {
		$paged = (int) $query->get( 'paged' );
		$total = \min( QueryBuilder::MAX_PAGE, (int) $query->max_num_pages );
		return array( \max( 1, \min( $paged, QueryBuilder::MAX_PAGE ) ), $total );
	}
}
