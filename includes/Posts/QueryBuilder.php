<?php
/**
 * Baut die `WP_Query`-Argumente des Posts-Blocks aus seinen Attributen
 * (UMSETZPLAN Kap. 6 und 7.2).
 *
 * Alle Attribute sind unvertrauenswürdig (frei änderbares JSON im
 * Beitrag). Darum gilt immer:
 * - nur veröffentlichte Beiträge ohne Passwort,
 * - nur erlaubte Post-Typen (öffentlich, `show_in_rest`),
 * - Taxonomien nur, wenn sie zum Post-Typ gehören,
 * - Sortierung nach einem Feld nur über bekannte Felder ({@see SortFields}),
 * - Obergrenzen für Anzahl, Offset, Seiten und ID-Listen.
 *
 * Die Klasse ruft selbst keine WordPress-Funktionen auf; was erlaubt ist,
 * kommt über {@see QueryEnvironment} herein (testbar ohne WordPress).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Posts;

/**
 * Reine Umrechnung Attribute → Abfrage.
 */
final class QueryBuilder {

	public const MAX_PER_PAGE = 50;

	public const MAX_OFFSET = 100;

	public const MAX_PAGE = 1000;

	public const MAX_IDS = 50;

	public const ORDER_BY = array( 'date', 'modified', 'title', 'menu_order', 'rand', 'comment_count', 'meta' );

	/** Name der Meta-Klausel für die Sortierung. */
	public const SORT_CLAUSE = 'cf65_sort';

	/**
	 * Konstruktor.
	 *
	 * @param QueryEnvironment $environment Erlaubte Werte und aktueller Zustand.
	 */
	public function __construct( private readonly QueryEnvironment $environment ) {}

	/**
	 * Ganzzahl in einem Bereich, sonst Standard.
	 *
	 * @param mixed $value    Rohwert.
	 * @param int   $min      Minimum.
	 * @param int   $max      Maximum.
	 * @param int   $fallback Standard.
	 */
	public static function int_in( mixed $value, int $min, int $max, int $fallback ): int {
		if ( \is_float( $value ) && \floor( $value ) === $value ) {
			$value = (int) $value;
		}
		return \is_int( $value ) && $value >= $min && $value <= $max ? $value : $fallback;
	}

	/**
	 * Liste positiver, eindeutiger Ganzzahlen (höchstens MAX_IDS).
	 *
	 * @param mixed $value Rohwert.
	 * @return list<int>
	 */
	public static function ids( mixed $value ): array {
		if ( ! \is_array( $value ) ) {
			return array();
		}
		$ids = array();
		foreach ( $value as $id ) {
			if ( \is_int( $id ) && $id > 0 && ! \in_array( $id, $ids, true ) ) {
				$ids[] = $id;
			}
			if ( \count( $ids ) >= self::MAX_IDS ) {
				break;
			}
		}
		return $ids;
	}

	/**
	 * Gültiger Post-Typ (Standard `post`, sonst null).
	 *
	 * @param mixed $value Attribut `postType`.
	 */
	public function post_type( mixed $value ): ?string {
		$type = \is_string( $value ) && '' !== $value ? $value : 'post';
		return \in_array( $type, $this->environment->post_types, true ) ? $type : null;
	}

	/**
	 * Anzahl je Seite.
	 *
	 * @param array<mixed> $attributes Attribute.
	 */
	public static function per_page( array $attributes ): int {
		return self::int_in( $attributes['perPage'] ?? null, 1, self::MAX_PER_PAGE, 6 );
	}

	/**
	 * Gesamtzahl Seiten.
	 *
	 * @param int $found    Gefundene Beiträge (ohne Offset).
	 * @param int $offset   Offset.
	 * @param int $per_page Anzahl je Seite.
	 */
	public static function total_pages( int $found, int $offset, int $per_page ): int {
		$available = \max( 0, $found - $offset );
		return \min( self::MAX_PAGE, (int) \ceil( $available / \max( 1, $per_page ) ) );
	}

	/**
	 * Mit `inheritQuery` gilt ausserhalb von Archiven (Einzelansicht, Seite,
	 * Editor-Vorschau) nur Inhaltstyp, Anzahl und Seitenzahlen: die neuesten
	 * Beiträge. Filter und Sortierung bestimmt im Archiv WordPress.
	 *
	 * @param array<mixed> $attributes Attribute.
	 * @return array<mixed>
	 */
	public static function without_filters( array $attributes ): array {
		if ( true !== ( $attributes['inheritQuery'] ?? null ) ) {
			return $attributes;
		}
		return \array_intersect_key( $attributes, \array_flip( array( 'postType', 'perPage', 'pagination', 'excludeCurrent' ) ) );
	}

	/**
	 * Abfrage-Argumente oder null (ungültiger Post-Typ).
	 *
	 * @param array<mixed> $attributes Attribute des Blocks.
	 * @param int          $page       Aktuelle Seite (1 = erste).
	 * @return array<string, mixed>|null
	 */
	public function build( array $attributes, int $page = 1 ): ?array {
		$attributes = self::without_filters( $attributes );
		$type       = $this->post_type( $attributes['postType'] ?? null );
		if ( null === $type ) {
			return null;
		}
		$per_page  = self::per_page( $attributes );
		$offset    = self::int_in( $attributes['offset'] ?? null, 0, self::MAX_OFFSET, 0 );
		$paginated = 'numbers' === ( $attributes['pagination'] ?? null );
		$page      = $paginated ? \max( 1, \min( $page, self::MAX_PAGE ) ) : 1;
		$order     = 'asc' === ( $attributes['order'] ?? null ) ? 'ASC' : 'DESC';

		$args = array(
			'post_type'           => $type,
			'post_status'         => 'publish',
			'has_password'        => false,
			'posts_per_page'      => $per_page,
			'offset'              => $offset + ( $page - 1 ) * $per_page,
			'ignore_sticky_posts' => true,
			'no_found_rows'       => ! $paginated,
			'order'               => $order,
			'orderby'             => 'date',
		);

		$order_by = \is_string( $attributes['orderBy'] ?? null ) && \in_array( $attributes['orderBy'], self::ORDER_BY, true )
			? $attributes['orderBy']
			: 'date';
		if ( 'meta' === $order_by ) {
			$key = $attributes['metaKey'] ?? null;
			if ( \is_string( $key ) && \in_array( $key, $this->environment->sort_keys( $type ), true ) ) {
				$numeric            = 'number' === ( $attributes['metaType'] ?? null );
				$args['meta_query'] = array( // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_query -- nur Sortierung nach einem erlaubten Feld.
					'relation'        => 'OR',
					self::SORT_CLAUSE => array(
						'key'     => $key,
						'compare' => 'EXISTS',
						'type'    => $numeric ? 'NUMERIC' : 'CHAR',
					),
					array(
						'key'     => $key,
						'compare' => 'NOT EXISTS',
					),
				);
				$args['orderby']    = array(
					self::SORT_CLAUSE => $order,
					'date'            => 'DESC',
				);
				unset( $args['order'] );
			}
		} else {
			$args['orderby'] = $order_by;
		}

		$tax_query = $this->tax_query( $type, $attributes['taxQuery'] ?? null );
		if ( array() !== $tax_query ) {
			$args['tax_query'] = $tax_query; // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query -- gewählter Filter.
		}

		$authors = self::ids( $attributes['authors'] ?? null );
		if ( array() !== $authors ) {
			$args['author__in'] = $authors;
		}

		$include = self::ids( $attributes['include'] ?? null );
		if ( array() !== $include ) {
			$args['post__in'] = $include;
		}

		$exclude = self::ids( $attributes['exclude'] ?? null );
		if ( false !== ( $attributes['excludeCurrent'] ?? true ) && $this->environment->current_id > 0 ) {
			$exclude[] = $this->environment->current_id;
		}
		if ( array() !== $exclude ) {
			$args['post__not_in'] = \array_values( \array_unique( $exclude ) );
		}

		return $args;
	}

	/**
	 * Taxonomie-Filter: nur Taxonomien des Post-Typs, Begriffe als IDs.
	 * Mehrere Taxonomien müssen alle zutreffen (AND), innerhalb einer
	 * genügt ein Begriff.
	 *
	 * @param string $type  Post-Typ.
	 * @param mixed  $value Attribut `taxQuery` (`{ taxonomie: [IDs] }`).
	 * @return array<int|string, mixed>
	 */
	public function tax_query( string $type, mixed $value ): array {
		if ( ! \is_array( $value ) ) {
			return array();
		}
		$allowed = $this->environment->taxonomies( $type );
		$query   = array();
		foreach ( $value as $taxonomy => $terms ) {
			if ( ! \is_string( $taxonomy ) || ! \in_array( $taxonomy, $allowed, true ) ) {
				continue;
			}
			$ids = self::ids( $terms );
			if ( array() === $ids ) {
				continue;
			}
			$query[] = array(
				'taxonomy' => $taxonomy,
				'field'    => 'term_id',
				'terms'    => $ids,
			);
		}
		if ( \count( $query ) > 1 ) {
			$query['relation'] = 'AND';
		}
		return $query;
	}
}
