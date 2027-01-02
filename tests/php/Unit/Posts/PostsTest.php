<?php
/**
 * Tests für den Posts-Block: Abfrage aus unvertrauenswürdigen Attributen,
 * Seitenzahlen und Element-Gruppen. Die Ausgabe mit echten Beiträgen prüfen
 * die E2E-Tests.
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Posts;

use Brain\Monkey\Functions;
use Cf65\Blocks\Dynamic\DynamicRegistry;
use Cf65\Blocks\Posts\ArchiveQuery;
use Cf65\Blocks\Posts\ItemRenderer;
use Cf65\Blocks\Posts\Pagination;
use Cf65\Blocks\Posts\PostsRenderer;
use Cf65\Blocks\Posts\QueryBuilder;
use Cf65\Blocks\Posts\QueryEnvironment;
use Cf65\Blocks\Posts\SortFields;
use Cf65\Blocks\Tests\Unit\TestCase;

final class PostsTest extends TestCase {

	protected function setUp(): void {
		parent::setUp();
		$escape = static fn ( string $text ): string => \htmlspecialchars( $text, ENT_QUOTES, 'UTF-8' );
		Functions\when( '__' )->returnArg( 1 );
		Functions\when( 'esc_attr' )->alias( $escape );
		Functions\when( 'esc_url' )->alias( $escape );
	}

	private function builder( int $current = 0 ): QueryBuilder {
		return new QueryBuilder(
			new QueryEnvironment(
				array( 'post', 'page', 'event' ),
				static fn ( string $type ): array => 'post' === $type ? array( 'category', 'post_tag' ) : array(),
				static fn ( string $type ): array => 'event' === $type ? array( 'event_date' ) : array(),
				$current
			)
		);
	}

	public function test_defaults_are_safe(): void {
		$args = $this->builder()->build( array() );
		self::assertIsArray( $args );
		self::assertSame( 'post', $args['post_type'] );
		self::assertSame( 'publish', $args['post_status'] );
		self::assertFalse( $args['has_password'] );
		self::assertSame( 6, $args['posts_per_page'] );
		self::assertSame( 0, $args['offset'] );
		self::assertTrue( $args['no_found_rows'] );
		self::assertTrue( $args['ignore_sticky_posts'] );
		self::assertSame( 'date', $args['orderby'] );
		self::assertSame( 'DESC', $args['order'] );
		self::assertArrayNotHasKey( 'post__not_in', $args );
	}

	public function test_unknown_post_type_gives_no_query(): void {
		self::assertNull( $this->builder()->build( array( 'postType' => 'attachment' ) ) );
		self::assertSame( 'post', $this->builder()->build( array( 'postType' => array( 'page' ) ) )['post_type'] ?? null );
		self::assertSame( 'post', $this->builder()->build( array( 'postType' => '' ) )['post_type'] ?? null );
	}

	public function test_limits_are_enforced(): void {
		$args = $this->builder()->build(
			array(
				'perPage'    => 500,
				'offset'     => -3,
				'orderBy'    => 'post_password',
				'order'      => 'asc',
				'pagination' => 'numbers',
			),
			5000
		);
		self::assertIsArray( $args );
		self::assertSame( 6, $args['posts_per_page'] );
		self::assertSame( 0 + ( QueryBuilder::MAX_PAGE - 1 ) * 6, $args['offset'] );
		self::assertSame( 'date', $args['orderby'] );
		self::assertSame( 'ASC', $args['order'] );
		self::assertFalse( $args['no_found_rows'] );
	}

	public function test_page_and_offset(): void {
		$args = $this->builder()->build(
			array(
				'perPage'    => 4,
				'offset'     => 2,
				'pagination' => 'numbers',
			),
			3
		);
		self::assertSame( 2 + 2 * 4, $args['offset'] ?? null );

		// Ohne Seitenzahlen zählt die Seite nicht.
		$args = $this->builder()->build( array( 'perPage' => 4 ), 3 );
		self::assertSame( 0, $args['offset'] ?? null );
	}

	public function test_meta_sort_only_with_known_field(): void {
		$args = $this->builder()->build(
			array(
				'postType' => 'event',
				'orderBy'  => 'meta',
				'metaKey'  => 'event_date',
				'metaType' => 'number',
				'order'    => 'asc',
			)
		);
		self::assertIsArray( $args );
		self::assertSame( 'NUMERIC', $args['meta_query'][ QueryBuilder::SORT_CLAUSE ]['type'] );
		self::assertSame( 'NOT EXISTS', $args['meta_query'][0]['compare'] );
		self::assertSame(
			array(
				QueryBuilder::SORT_CLAUSE => 'ASC',
				'date'                    => 'DESC',
			),
			$args['orderby']
		);

		$args = $this->builder()->build(
			array(
				'postType' => 'event',
				'orderBy'  => 'meta',
				'metaKey'  => '_wp_page_template',
			)
		);
		self::assertIsArray( $args );
		self::assertArrayNotHasKey( 'meta_query', $args );
		self::assertSame( 'date', $args['orderby'] );
	}

	public function test_tax_query_only_with_taxonomies_of_the_type(): void {
		$builder = $this->builder();
		self::assertSame( array(), $builder->tax_query( 'post', 'x' ) );
		self::assertSame( array(), $builder->tax_query( 'page', array( 'category' => array( 1 ) ) ) );
		self::assertSame(
			array(
				array(
					'taxonomy' => 'category',
					'field'    => 'term_id',
					'terms'    => array( 3, 4 ),
				),
			),
			$builder->tax_query(
				'post',
				array(
					'category' => array( 3, '5', 4, 3, -1 ),
					'secret'   => array( 1 ),
					'post_tag' => array(),
				)
			)
		);
		$query = $builder->tax_query(
			'post',
			array(
				'category' => array( 1 ),
				'post_tag' => array( 2 ),
			)
		);
		self::assertSame( 'AND', $query['relation'] );
	}

	public function test_ids_and_current_post(): void {
		$args = $this->builder( 9 )->build(
			array(
				'authors' => array( 1, '2', 1 ),
				'include' => array( 5, 0, 6.0 ),
				'exclude' => array( 7, 9 ),
			)
		);
		self::assertIsArray( $args );
		self::assertSame( array( 1 ), $args['author__in'] );
		self::assertSame( array( 5 ), $args['post__in'] );
		self::assertSame( array( 7, 9 ), $args['post__not_in'] );

		$args = $this->builder( 9 )->build( array( 'excludeCurrent' => false ) );
		self::assertArrayNotHasKey( 'post__not_in', $args ?? array() );

		self::assertCount( QueryBuilder::MAX_IDS, QueryBuilder::ids( \range( 1, 80 ) ) );
	}

	public function test_inherit_query_ignores_filters(): void {
		$attributes = array(
			'inheritQuery'   => true,
			'postType'       => 'post',
			'perPage'        => 3,
			'offset'         => 2,
			'orderBy'        => 'title',
			'order'          => 'asc',
			'pagination'     => 'numbers',
			'excludeCurrent' => true,
			'taxQuery'       => array( 'category' => array( 5 ) ),
		);
		self::assertSame(
			array(
				'postType'       => 'post',
				'perPage'        => 3,
				'pagination'     => 'numbers',
				'excludeCurrent' => true,
			),
			QueryBuilder::without_filters( $attributes )
		);
		$args = $this->builder()->build( $attributes );
		self::assertIsArray( $args );
		self::assertSame( 0, $args['offset'] );
		self::assertSame( 'date', $args['orderby'] );
		self::assertSame( 'DESC', $args['order'] );
		self::assertArrayNotHasKey( 'tax_query', $args );
		// Ohne inheritQuery bleibt alles.
		$attributes['inheritQuery'] = 'true';
		self::assertSame( $attributes, QueryBuilder::without_filters( $attributes ) );
	}

	public function test_archive_query_needs_inherit_and_main_query(): void {
		Functions\when( 'wp_is_serving_rest_request' )->justReturn( false );
		self::assertNull( ArchiveQuery::main( array() ) );
		self::assertNull( ArchiveQuery::main( array( 'inheritQuery' => 1 ) ) );
		unset( $GLOBALS['wp_the_query'] );
		self::assertNull( ArchiveQuery::main( array( 'inheritQuery' => true ) ) );
		$GLOBALS['wp_the_query'] = new \stdClass();
		self::assertNull( ArchiveQuery::main( array( 'inheritQuery' => true ) ) );
		unset( $GLOBALS['wp_the_query'] );
	}

	public function test_total_pages(): void {
		self::assertSame( 0, QueryBuilder::total_pages( 0, 0, 6 ) );
		self::assertSame( 2, QueryBuilder::total_pages( 12, 0, 6 ) );
		self::assertSame( 3, QueryBuilder::total_pages( 13, 0, 6 ) );
		self::assertSame( 2, QueryBuilder::total_pages( 13, 2, 6 ) );
		self::assertSame( 0, QueryBuilder::total_pages( 2, 5, 6 ) );
		self::assertSame( QueryBuilder::MAX_PAGE, QueryBuilder::total_pages( 999999, 0, 1 ) );
	}

	public function test_pagination_param_and_current(): void {
		self::assertSame( 'cf65-page-abc123', Pagination::param( 'abc123' ) );
		self::assertSame( 'cf65-page', Pagination::param( 'A"><x' ) );
		self::assertSame( 3, Pagination::current( '3' ) );
		self::assertSame( 1, Pagination::current( '0' ) );
		self::assertSame( 1, Pagination::current( '03' ) );
		self::assertSame( 1, Pagination::current( '2x' ) );
		self::assertSame( 1, Pagination::current( "2\n" ) );
		self::assertSame( 1, Pagination::current( array( '2' ) ) );
		self::assertSame( 1, Pagination::current( '99999' ) );
		self::assertSame( QueryBuilder::MAX_PAGE, Pagination::current( '9999' ) );
	}

	public function test_pagination_pages(): void {
		self::assertSame( array(), Pagination::pages( 1, 1 ) );
		self::assertSame( array( 1, 2, 3 ), Pagination::pages( 1, 3 ) );
		self::assertSame( array( 1, 2, 0, 10 ), Pagination::pages( 1, 10 ) );
		self::assertSame( array( 1, 0, 4, 5, 6, 0, 10 ), Pagination::pages( 5, 10 ) );
		// Lücke aus einer Seite wird zur Seite.
		self::assertSame( array( 1, 2, 3, 4, 5, 0, 10 ), Pagination::pages( 4, 10 ) );
		self::assertSame( array( 1, 0, 9, 10 ), Pagination::pages( 99, 10 ) );
	}

	public function test_pagination_html(): void {
		$url  = static fn ( int $page ): string => '/?p=' . $page;
		$html = Pagination::html( 2, 3, $url, 'Seiten' );
		self::assertStringContainsString( '<nav class="cf65-posts__pagination" aria-label="Seiten">', $html );
		self::assertStringContainsString( 'class="cf65-posts__page is-prev" href="/?p=1" aria-label="Vorherige Seite"', $html );
		self::assertStringContainsString( 'class="cf65-posts__page is-next" href="/?p=3" aria-label="Nächste Seite"', $html );
		self::assertStringContainsString( 'class="cf65-posts__page is-current" aria-current="page" aria-label="Seite 2">2</a>', $html );
		self::assertStringContainsString( '<a class="cf65-posts__page" href="/?p=3" aria-label="Seite 3">3</a>', $html );
		self::assertSame( '', Pagination::html( 1, 1, $url, 'Seiten' ) );
		self::assertStringNotContainsString( 'is-prev', Pagination::html( 1, 2, $url, 'Seiten' ) );
	}

	public function test_elements_and_groups(): void {
		self::assertSame( ItemRenderer::DEFAULT_ELEMENTS, ItemRenderer::elements( null ) );
		self::assertSame( array( 'title', 'image' ), ItemRenderer::elements( array( 'title', 'x', 'title', 'image', 3 ) ) );
		self::assertSame(
			array( array( 'image' ), array( 'title' ), array( 'date', 'author' ), array( 'excerpt' ), array( 'terms' ) ),
			ItemRenderer::groups( array( 'image', 'title', 'date', 'author', 'excerpt', 'terms' ) )
		);
		self::assertSame(
			array( array( 'comments', 'date' ), array( 'title' ) ),
			ItemRenderer::groups( array( 'comments', 'date', 'title' ) )
		);
		self::assertSame( 3, ItemRenderer::title_level( 9 ) );
		self::assertSame( 2, ItemRenderer::title_level( 2 ) );
		self::assertSame( 'medium_large', ItemRenderer::image_size( 'huge' ) );
		self::assertSame( 'large', ItemRenderer::image_size( 'large' ) );
	}

	public function test_anchor(): void {
		Functions\when( 'wp_strip_all_tags' )->alias( static fn ( string $text ): string => \strip_tags( $text ) );
		self::assertSame( 'news', PostsRenderer::anchor( array( 'anchor' => 'news' ) ) );
		self::assertSame( 'cf65-posts-abc123', PostsRenderer::anchor( array( 'anchor' => '1"x', 'uniqueId' => 'abc123' ) ) );
		self::assertSame( '', PostsRenderer::anchor( array() ) );
		self::assertSame( 'Mehr', ItemRenderer::text( ' <b>Mehr</b> ', 'x' ) );
		self::assertSame( 'x', ItemRenderer::text( null, 'x' ) );
	}

	public function test_render_callback_skips_inner_blocks(): void {
		$renderer = new PostsRenderer( new SortFields( new DynamicRegistry() ) );
		$settings = $renderer->add_render_callback( array(), array( 'name' => 'cf65/posts' ) );
		self::assertTrue( $settings['skip_inner_blocks'] );
		self::assertArrayHasKey( 'render_callback', $settings );
		self::assertSame( array(), $renderer->add_render_callback( array(), array( 'name' => 'cf65/text' ) ) );
	}
}
