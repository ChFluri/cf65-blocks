<?php
/**
 * Posts-Block (cf65/posts), dynamisch.
 *
 * Fragt Beiträge ab ({@see QueryBuilder}) und gibt sie als Raster aus:
 * - feste Layouts „Karte“ und „Liste“ ({@see ItemRenderer}),
 * - oder das Item-Template: die Innenblöcke des Posts-Blocks, für jeden
 *   Beitrag mit dessen `postId`/`postType` im Block-Kontext gerendert (wie
 *   der Query Loop) – dynamische Werte zeigen so den jeweiligen Beitrag.
 *
 * Seitenzahlen sind Links mit eigenem URL-Parameter ({@see Pagination}),
 * ohne JavaScript. Mit „Beiträge des aktuellen Archivs“ übernimmt der Block
 * auf Archivseiten die Hauptabfrage samt deren Seitenzahlen
 * ({@see ArchiveQuery}).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Posts;

use Cf65\Blocks\Security\Sanitizer;

/**
 * Render-Callback des Posts-Blocks.
 */
final class PostsRenderer {

	public const BLOCK = 'cf65/posts';

	/** Maximale Verschachtelung (Posts-Block im Item-Template …). */
	private const MAX_DEPTH = 2;

	/**
	 * Aktuelle Verschachtelung.
	 *
	 * @var int
	 */
	private static int $depth = 0;

	/**
	 * Konstruktor.
	 *
	 * @param SortFields   $sort_fields Sortierbare Felder.
	 * @param ItemRenderer $items       Feste Layouts.
	 */
	public function __construct(
		private readonly SortFields $sort_fields,
		private readonly ItemRenderer $items = new ItemRenderer()
	) {}

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_filter( 'block_type_metadata_settings', array( $this, 'add_render_callback' ), 10, 2 );
	}

	/**
	 * Render-Callback setzen; Innenblöcke (Item-Template) nicht vorab rendern.
	 *
	 * @param array<mixed> $settings Einstellungen des Blocktyps.
	 * @param array<mixed> $metadata block.json.
	 * @return array<mixed>
	 */
	public function add_render_callback( array $settings, array $metadata ): array {
		if ( self::BLOCK === ( $metadata['name'] ?? null ) ) {
			$settings['render_callback']   = array( $this, 'render' );
			$settings['skip_inner_blocks'] = true;
		}
		return $settings;
	}

	/**
	 * Anker des Blocks: eigener HTML-Anker, sonst aus der uniqueId.
	 *
	 * @param array<mixed> $attributes Attribute.
	 */
	public static function anchor( array $attributes ): string {
		$anchor = $attributes['anchor'] ?? null;
		if ( \is_string( $anchor ) && 1 === \preg_match( '/^[A-Za-z][\w-]*$/', $anchor ) ) {
			return $anchor;
		}
		$id = Sanitizer::unique_id( $attributes['uniqueId'] ?? null );
		return null !== $id ? 'cf65-posts-' . $id : '';
	}

	/**
	 * Render-Callback.
	 *
	 * @param array<mixed>   $attributes Attribute (inkl. Standardwerte).
	 * @param string         $content    Inhalt (leer, Innenblöcke übersprungen).
	 * @param \WP_Block|null $block      Blockinstanz.
	 */
	public function render( array $attributes, string $content = '', ?\WP_Block $block = null ): string {
		if ( self::$depth >= self::MAX_DEPTH ) {
			return '';
		}
		$current = $block?->context['postId'] ?? null;
		if ( ! \is_int( $current ) || $current <= 0 ) {
			// Im Loop bzw. in der Editor-Vorschau (block-renderer setzt den globalen Beitrag).
			$current = (int) \get_the_ID();
		}
		if ( $current <= 0 && \is_singular() ) {
			$current = (int) \get_queried_object_id();
		}

		$anchor   = self::anchor( $attributes );
		$fragment = '' !== $anchor ? '#' . $anchor : '';
		$main     = ArchiveQuery::main( $attributes );
		if ( null !== $main ) {
			// Archiv: Beiträge und Seitenzahlen der Hauptabfrage (…/page/2/).
			$posts            = ArchiveQuery::posts( $main );
			[ $page, $total ] = ArchiveQuery::pages( $main );
			$url              = static fn ( int $target ): string => \get_pagenum_link( $target, false ) . $fragment;
		} else {
			$builder = new QueryBuilder( QueryEnvironment::from_wordpress( $this->sort_fields, $current ) );
			$param   = Pagination::param( $attributes['uniqueId'] ?? null );
			// Nur lesend: Seitenzahl für die Abfrage, streng geprüft (keine Formularaktion).
			// phpcs:ignore WordPress.Security.NonceVerification.Recommended, WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
			$page = Pagination::current( isset( $_GET[ $param ] ) ? \wp_unslash( $_GET[ $param ] ) : null );
			$args = $builder->build( $attributes, $page );
			if ( null === $args ) {
				return '';
			}
			$query  = new \WP_Query( $args );
			$posts  = \array_values( \array_filter( (array) $query->posts, static fn ( mixed $post ): bool => $post instanceof \WP_Post ) );
			$limits = QueryBuilder::without_filters( $attributes );
			$total  = QueryBuilder::total_pages(
				(int) $query->found_posts,
				QueryBuilder::int_in( $limits['offset'] ?? null, 0, QueryBuilder::MAX_OFFSET, 0 ),
				QueryBuilder::per_page( $limits )
			);
			$url    = static fn ( int $target ): string => ( 1 === $target ? \remove_query_arg( $param ) : \add_query_arg( $param, $target ) ) . $fragment;
		}
		$id     = Sanitizer::unique_id( $attributes['uniqueId'] ?? null );
		$layout = \in_array( $attributes['layout'] ?? null, array( 'list', 'template' ), true ) ? $attributes['layout'] : 'card';
		$extra  = array( 'class' => 'cf65-block cf65-posts' . ( null !== $id ? ' cf65-' . $id : '' ) . ' is-layout-' . $layout );
		if ( '' !== $anchor ) {
			$extra['id'] = $anchor;
		}
		$open = '<div ' . \get_block_wrapper_attributes( $extra ) . '>';

		if ( array() === $posts ) {
			$empty = ItemRenderer::text( $attributes['noResults'] ?? null, '' );
			return '' !== $empty ? $open . '<p class="cf65-posts__empty">' . \esc_html( $empty ) . '</p></div>' : '';
		}

		++self::$depth;
		try {
			$items = 'template' === $layout && null !== $block && array() !== ( $block->parsed_block['innerBlocks'] ?? array() )
				? $this->template_items( $posts, $block )
				: \array_map( fn ( \WP_Post $post ): string => $this->items->render( $post, $attributes ), $posts );
		} finally {
			--self::$depth;
		}

		$html = $open . '<ul class="cf65-posts__grid" role="list">';
		foreach ( $items as $item ) {
			$html .= '<li class="cf65-posts__item">' . $item . '</li>';
		}
		$html .= '</ul>';

		if ( 'numbers' === ( $attributes['pagination'] ?? null ) ) {
			$html .= Pagination::html( $page, $total, $url, \__( 'Seiten', 'cf65-blocks' ) );
		}
		return $html . '</div>';
	}

	/**
	 * Item-Template für jeden Beitrag rendern.
	 *
	 * @param array     $posts Beiträge.
	 * @param \WP_Block $block Posts-Block.
	 * @phpstan-param list<\WP_Post> $posts
	 * @return list<string>
	 */
	private function template_items( array $posts, \WP_Block $block ): array {
		// Nur die Innenblöcke rendern (wie core/post-template).
		$template              = $block->parsed_block;
		$template['blockName'] = 'core/null';

		$items = array();
		foreach ( $posts as $post ) {
			$GLOBALS['post'] = $post; // phpcs:ignore WordPress.WP.GlobalVariablesOverride.Prohibited -- wie der Query Loop: Kern-Blöcke im Template lesen den globalen Beitrag.
			\setup_postdata( $post );
			$items[] = ( new \WP_Block(
				$template,
				array(
					'postId'   => $post->ID,
					'postType' => $post->post_type,
				)
			) )->render( array( 'dynamic' => false ) );
		}
		\wp_reset_postdata();
		return $items;
	}
}
