<?php
/**
 * Was der Posts-Block abfragen darf, plus der aktuelle Beitrag.
 *
 * {@see self::from_wordpress()} liest die Werte aus WordPress; Tests
 * erzeugen die Umgebung direkt.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Posts;

/**
 * Erlaubte Post-Typen, Taxonomien und Sortierfelder.
 */
final class QueryEnvironment {

	/**
	 * Konstruktor.
	 *
	 * @param array    $post_types Erlaubte Post-Typen.
	 * @param \Closure $taxonomies Taxonomien je Post-Typ.
	 * @param \Closure $sort_keys  Sortierfelder (Meta-Schlüssel) je Post-Typ.
	 * @param int      $current_id Aktueller Beitrag (0 = keiner).
	 * @phpstan-param list<string> $post_types
	 * @phpstan-param \Closure(string): list<string> $taxonomies
	 * @phpstan-param \Closure(string): list<string> $sort_keys
	 */
	public function __construct(
		public readonly array $post_types,
		private readonly \Closure $taxonomies,
		private readonly \Closure $sort_keys,
		public readonly int $current_id = 0
	) {}

	/**
	 * Taxonomien eines Post-Typs.
	 *
	 * @param string $type Post-Typ.
	 * @return list<string>
	 */
	public function taxonomies( string $type ): array {
		return ( $this->taxonomies )( $type );
	}

	/**
	 * Erlaubte Meta-Schlüssel für die Sortierung.
	 *
	 * @param string $type Post-Typ.
	 * @return list<string>
	 */
	public function sort_keys( string $type ): array {
		return ( $this->sort_keys )( $type );
	}

	/**
	 * Öffentliche Post-Typen mit REST (ohne Anhänge).
	 *
	 * @return list<string>
	 */
	public static function public_post_types(): array {
		$types = \get_post_types(
			array(
				'public'       => true,
				'show_in_rest' => true,
			)
		);
		unset( $types['attachment'] );
		return \array_values( \array_map( 'strval', $types ) );
	}

	/**
	 * Öffentliche Taxonomien (mit REST) eines Post-Typs.
	 *
	 * @param string $type Post-Typ.
	 * @return list<string>
	 */
	public static function public_taxonomies( string $type ): array {
		$list = array();
		foreach ( \get_object_taxonomies( $type, 'objects' ) as $name => $taxonomy ) {
			if ( $taxonomy->public && $taxonomy->show_in_rest ) {
				$list[] = (string) $name;
			}
		}
		return $list;
	}

	/**
	 * Umgebung aus WordPress.
	 *
	 * @param SortFields $sort_fields Sortierfelder.
	 * @param int        $current_id  Aktueller Beitrag.
	 */
	public static function from_wordpress( SortFields $sort_fields, int $current_id = 0 ): self {
		return new self(
			self::public_post_types(),
			\Closure::fromCallable( array( self::class, 'public_taxonomies' ) ),
			static fn ( string $type ): array => \array_keys( $sort_fields->for_post_type( $type ) ),
			$current_id
		);
	}
}
