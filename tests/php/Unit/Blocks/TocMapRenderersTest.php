<?php
/**
 * Tests für die reinen Teile von Inhaltsverzeichnis und Karte. Das
 * Einsetzen ins fertige HTML (WP_HTML_Tag_Processor, the_content) prüfen
 * die E2E-Tests.
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Blocks;

use Brain\Monkey\Functions;
use Cf65\Blocks\Blocks\MapRenderer;
use Cf65\Blocks\Blocks\TocRenderer;
use Cf65\Blocks\Tests\Unit\TestCase;

final class TocMapRenderersTest extends TestCase {

	protected function setUp(): void {
		parent::setUp();
		$escape = static fn ( string $text ): string => \htmlspecialchars( $text, ENT_QUOTES, 'UTF-8' );
		Functions\when( '__' )->returnArg( 1 );
		Functions\when( 'esc_html__' )->alias( $escape );
		Functions\when( 'esc_attr' )->alias( $escape );
		Functions\when( 'esc_html' )->alias( $escape );
		Functions\when( 'wp_strip_all_tags' )->alias( static fn ( string $text ): string => \trim( \strip_tags( $text ) ) );
		Functions\when( 'sanitize_title' )->alias(
			static fn ( string $text ): string => \trim( (string) \preg_replace( '/[^a-z0-9]+/', '-', \strtolower( \strtr( $text, array( 'Ü' => 'u', 'ü' => 'u', 'ä' => 'a', 'ö' => 'o' ) ) ) ), '-' )
		);
	}

	public function test_toc_levels_are_clamped_and_ordered(): void {
		self::assertSame( array( 2, 3 ), TocRenderer::levels( array() ) );
		self::assertSame( array( 3, 5 ), TocRenderer::levels( array( 'minLevel' => 5, 'maxLevel' => 3 ) ) );
		self::assertSame( array( 2, 3 ), TocRenderer::levels( array( 'minLevel' => 1, 'maxLevel' => '4' ) ) );
		self::assertSame( array( 2, 6 ), TocRenderer::levels( array( 'minLevel' => 2, 'maxLevel' => 6 ) ) );
	}

	public function test_toc_text_and_title_are_plain(): void {
		self::assertSame( 'A & B', TocRenderer::text( " <em>A</em>  &amp;\n B " ) );
		self::assertSame( 'Inhalt', TocRenderer::title( '<b>Inhalt</b>' ) );
		self::assertSame( '', TocRenderer::title( null ) );
	}

	public function test_toc_ids_are_unique(): void {
		$taken = array( 'einleitung' => 1 );
		self::assertSame( 'einleitung-2', TocRenderer::make_id( 'Einleitung', $taken ) );
		self::assertSame( 'einleitung-3', TocRenderer::make_id( 'Einleitung', $taken ) );
		self::assertSame( 'uber-uns', TocRenderer::make_id( 'Über uns', $taken ) );
		self::assertSame( 'abschnitt', TocRenderer::make_id( '???', $taken ) );
		self::assertSame( 'abschnitt-2', TocRenderer::make_id( '!!!', $taken ) );
	}

	public function test_toc_list_is_nested_by_level(): void {
		$item = static fn ( int $level, string $id ): array => array(
			'level' => $level,
			'id'    => $id,
			'text'  => \strtoupper( $id ),
		);
		$a    = '<li><a href="#a">A</a>';
		$b    = '<li><a href="#b">B</a>';
		$c    = '<li><a href="#c">C</a>';
		$d    = '<li><a href="#d">D</a>';
		$ul   = '<ul class="cf65-toc__list">';

		self::assertSame( '', TocRenderer::list_html( array() ) );
		self::assertSame(
			$ul . $a . $ul . $b . '</li>' . $c . '</li></ul></li>' . $d . '</li></ul>',
			TocRenderer::list_html( array( $item( 2, 'a' ), $item( 3, 'b' ), $item( 3, 'c' ), $item( 2, 'd' ) ) )
		);
		// Beginnt tiefer: späteres H2 bleibt auf der obersten Liste.
		self::assertSame(
			$ul . $a . '</li>' . $b . '</li></ul>',
			TocRenderer::list_html( array( $item( 3, 'a' ), $item( 2, 'b' ) ) )
		);
		self::assertStringContainsString(
			'href="#x&quot;y"',
			TocRenderer::list_html( array( $item( 2, 'x"y' ) ) )
		);
	}

	public function test_toc_render_callback_only_for_toc(): void {
		$renderer = new TocRenderer();
		self::assertArrayHasKey( 'render_callback', $renderer->add_render_callback( array(), array( 'name' => 'cf65/table-of-contents' ) ) );
		self::assertSame( array(), $renderer->add_render_callback( array(), array( 'name' => 'cf65/heading' ) ) );
	}

	public function test_toc_fill_leaves_other_content_alone(): void {
		$renderer = new TocRenderer();
		self::assertSame( '<h2>Ohne</h2>', $renderer->fill( '<h2>Ohne</h2>' ) );
		self::assertNull( $renderer->fill( null ) );
	}

	public function test_map_position_is_validated(): void {
		self::assertSame(
			array(
				'lat'  => 47.378177,
				'lng'  => 8.540192,
				'zoom' => 16,
			),
			MapRenderer::position(
				array(
					'lat'  => 47.3781771,
					'lng'  => 8.540192,
					'zoom' => 16,
				)
			)
		);
		self::assertSame( 15, MapRenderer::position( array( 'lat' => 1, 'lng' => 2, 'zoom' => 20 ) )['zoom'] ?? null );
		self::assertNull( MapRenderer::position( array( 'lat' => 91.0, 'lng' => 8.0 ) ) );
		self::assertNull( MapRenderer::position( array( 'lat' => 47.0, 'lng' => -180.5 ) ) );
		self::assertNull( MapRenderer::position( array( 'lat' => '47', 'lng' => 8.0 ) ) );
		self::assertNull( MapRenderer::position( array( 'lat' => \NAN, 'lng' => 8.0 ) ) );
		self::assertNull( MapRenderer::position( array( 'lng' => 8.0 ) ) );
	}

	public function test_map_default_link_text_is_translated(): void {
		Functions\when( 'esc_html__' )->alias( static fn ( string $text ): string => 'Open on OpenStreetMap' );
		$html = '<div><a class="cf65-map__link" href="#">' . MapRenderer::DEFAULT_LINK_TEXT . '</a></div>';

		self::assertSame( '<div><a class="cf65-map__link" href="#">Open on OpenStreetMap</a></div>', MapRenderer::translate_link( $html, array() ) );
		self::assertStringContainsString( 'Open on', MapRenderer::translate_link( $html, array( 'linkText' => MapRenderer::DEFAULT_LINK_TEXT ) ) );
		self::assertSame( $html, MapRenderer::translate_link( $html, array( 'linkText' => 'Anfahrt' ) ) );
	}

	public function test_map_parts_escape_the_address(): void {
		$parts = MapRenderer::parts( "Weg <1>\n8000 Ort" );
		self::assertStringContainsString( 'aria-label="Karte: Weg &lt;1&gt; 8000 Ort"', $parts['canvas'] );
		self::assertStringContainsString( ' hidden>', $parts['canvas'] );
		self::assertStringContainsString( 'data-wp-on--click="actions.load"', $parts['button'] );
		self::assertStringContainsString( 'aria-label="Karte"', MapRenderer::parts( '' )['canvas'] );
		self::assertSame( "Weg\nOrt", MapRenderer::text( "<b>Weg</b>\nOrt" ) );
	}
}
