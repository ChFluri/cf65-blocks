<?php
/**
 * Seitenzahlen des Posts-Blocks. Jede Seite hat eine eigene URL mit einem
 * Parameter pro Block (`cf65-page-<uniqueId>`), funktioniert also ohne
 * JavaScript und mit Seiten-Caches. Die Links springen zum Anfang des
 * Blocks (Anker).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Posts;

use Cf65\Blocks\Security\Sanitizer;

/**
 * Seitenzahlen und URL-Parameter.
 */
final class Pagination {

	/** Seiten links und rechts der aktuellen. */
	private const AROUND = 1;

	/**
	 * Name des URL-Parameters.
	 *
	 * @param mixed $unique_id uniqueId des Blocks.
	 */
	public static function param( mixed $unique_id ): string {
		$id = Sanitizer::unique_id( $unique_id );
		return null !== $id ? 'cf65-page-' . $id : 'cf65-page';
	}

	/**
	 * Aktuelle Seite aus dem Parameterwert (1 bei ungültig).
	 *
	 * @param mixed $value Wert aus `$_GET`.
	 */
	public static function current( mixed $value ): int {
		if ( ! \is_string( $value ) || 1 !== \preg_match( '/^[1-9][0-9]{0,3}$/D', $value ) ) {
			return 1;
		}
		return \min( (int) $value, QueryBuilder::MAX_PAGE );
	}

	/**
	 * Anzuzeigende Seiten; `0` steht für „…“.
	 *
	 * Immer erste und letzte Seite, die aktuelle und je eine daneben; eine
	 * Lücke aus nur einer Seite wird durch die Seite ersetzt.
	 *
	 * @param int $current Aktuelle Seite.
	 * @param int $total   Anzahl Seiten.
	 * @return list<int>
	 */
	public static function pages( int $current, int $total ): array {
		if ( $total < 2 ) {
			return array();
		}
		$current = \max( 1, \min( $current, $total ) );
		$show    = array( 1, $total );
		for ( $page = $current - self::AROUND; $page <= $current + self::AROUND; ++$page ) {
			if ( $page >= 1 && $page <= $total ) {
				$show[] = $page;
			}
		}
		$show = \array_values( \array_unique( $show ) );
		\sort( $show );

		$list     = array();
		$previous = 0;
		foreach ( $show as $page ) {
			if ( 2 === $page - $previous ) {
				$list[] = $page - 1;
			} elseif ( $page - $previous > 2 ) {
				$list[] = 0;
			}
			$list[]   = $page;
			$previous = $page;
		}
		return $list;
	}

	/**
	 * HTML der Navigation ('' bei nur einer Seite).
	 *
	 * @param int      $current Aktuelle Seite.
	 * @param int      $total   Anzahl Seiten.
	 * @param callable $url     Seite → URL (`fn( int $page ): string`).
	 * @param string   $label   Bezeichnung der Navigation.
	 */
	public static function html( int $current, int $total, callable $url, string $label ): string {
		$pages = self::pages( $current, $total );
		if ( array() === $pages ) {
			return '';
		}
		$current = \max( 1, \min( $current, $total ) );
		$link    = static fn ( int $page, string $text, string $modifier, string $aria ): string =>
			'<a class="cf65-posts__page' . ( '' !== $modifier ? ' ' . $modifier : '' ) . '" href="' . \esc_url( $url( $page ) ) . '"'
			. ( '' !== $aria ? ' aria-label="' . \esc_attr( $aria ) . '"' : '' ) . '>' . $text . '</a>';

		$html = '<nav class="cf65-posts__pagination" aria-label="' . \esc_attr( $label ) . '"><ul>';
		if ( $current > 1 ) {
			$html .= '<li>' . $link( $current - 1, '<span aria-hidden="true">‹</span>', 'is-prev', \__( 'Vorherige Seite', 'cf65-blocks' ) ) . '</li>';
		}
		foreach ( $pages as $page ) {
			if ( 0 === $page ) {
				$html .= '<li><span class="cf65-posts__page is-gap" aria-hidden="true">…</span></li>';
			} elseif ( $page === $current ) {
				$html .= '<li><a class="cf65-posts__page is-current" aria-current="page"'
					/* translators: %d: Seitenzahl. */
					. ' aria-label="' . \esc_attr( \sprintf( \__( 'Seite %d', 'cf65-blocks' ), $page ) ) . '">' . $page . '</a></li>';
			} else {
				/* translators: %d: Seitenzahl. */
				$html .= '<li>' . $link( $page, (string) $page, '', \sprintf( \__( 'Seite %d', 'cf65-blocks' ), $page ) ) . '</li>';
			}
		}
		if ( $current < $total ) {
			$html .= '<li>' . $link( $current + 1, '<span aria-hidden="true">›</span>', 'is-next', \__( 'Nächste Seite', 'cf65-blocks' ) ) . '</li>';
		}
		return $html . '</ul></nav>';
	}
}
