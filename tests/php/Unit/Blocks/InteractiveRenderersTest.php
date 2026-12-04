<?php
/**
 * Tests für die reinen Teile der Renderer von Accordion, Tabs und
 * „Mehr anzeigen“. Das Setzen der Attribute (WP_HTML_Tag_Processor) und
 * die Interactivity-Direktiven prüfen die E2E-Tests.
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Blocks;

use Brain\Monkey\Functions;
use Cf65\Blocks\Blocks\AccordionRenderer;
use Cf65\Blocks\Blocks\ExpandRenderer;
use Cf65\Blocks\Blocks\TabsRenderer;
use Cf65\Blocks\Tests\Unit\TestCase;

final class InteractiveRenderersTest extends TestCase {

	protected function setUp(): void {
		parent::setUp();
		$escape = static fn ( string $text ): string => \htmlspecialchars( $text, ENT_QUOTES, 'UTF-8' );
		Functions\when( 'esc_attr' )->alias( $escape );
		Functions\when( 'esc_html' )->alias( $escape );
		Functions\when( 'wp_strip_all_tags' )->alias( static fn ( string $text ): string => \strip_tags( $text ) );
		Functions\when( 'wp_interactivity_data_wp_context' )->alias(
			static fn ( array $context ): string => "data-wp-context='" . \json_encode( $context, JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_HEX_AMP ) . "'"
		);
	}

	public function test_accordion_group_name_only_when_exclusive_with_valid_id(): void {
		self::assertSame(
			'cf65-accordion-acc0rd01',
			AccordionRenderer::group_name(
				array(
					'cf65/accordionExclusive' => true,
					'cf65/accordionId'        => 'acc0rd01',
				)
			)
		);
		self::assertNull( AccordionRenderer::group_name( array( 'cf65/accordionId' => 'acc0rd01' ) ) );
		self::assertNull(
			AccordionRenderer::group_name(
				array(
					'cf65/accordionExclusive' => 'true',
					'cf65/accordionId'        => 'acc0rd01',
				)
			)
		);
		self::assertNull(
			AccordionRenderer::group_name(
				array(
					'cf65/accordionExclusive' => true,
					'cf65/accordionId'        => '"><script>',
				)
			)
		);
	}

	public function test_tab_title_is_the_inner_html_of_the_title_heading(): void {
		$html = '<div class="wp-block-cf65-tab cf65-block cf65-tab cf65-t4b00001"><h2 class="cf65-tab__title">Erster <em>Tab</em></h2>'
			. '<div class="cf65-tab__content"><h3 class="cf65-heading">Inhalt</h3></div></div>';

		self::assertSame( 'Erster <em>Tab</em>', TabsRenderer::extract_title( $html ) );
		self::assertSame( '', TabsRenderer::extract_title( '<div class="cf65-tab"><div class="cf65-tab__content"><h3>X</h3></div></div>' ) );
	}

	public function test_start_index_is_clamped(): void {
		self::assertSame( 1, TabsRenderer::start_index( 1, 3 ) );
		self::assertSame( 2, TabsRenderer::start_index( 9, 3 ) );
		self::assertSame( 0, TabsRenderer::start_index( -1, 3 ) );
		self::assertSame( 0, TabsRenderer::start_index( '2', 3 ) );
		self::assertSame( 2, TabsRenderer::start_index( 2.0, 3 ) );
	}

	public function test_insert_after_open_tag_respects_quoted_attributes(): void {
		self::assertSame(
			'<div class="a" data-x="1 > 0"><nav></nav><p>x</p></div>',
			TabsRenderer::insert_after_open_tag( '<div class="a" data-x="1 > 0"><p>x</p></div>', '<nav></nav>' )
		);
		self::assertSame( 'kein html', TabsRenderer::insert_after_open_tag( 'kein html', '<nav></nav>' ) );
	}

	public function test_key_uses_only_valid_unique_ids(): void {
		self::assertSame( 't4bs0001', TabsRenderer::key( 't4bs0001' ) );
		self::assertSame( '', TabsRenderer::key( null ) );
		self::assertSame( '', TabsRenderer::key( 'x y' ) );
	}

	public function test_tablist_marks_the_active_tab(): void {
		$html = TabsRenderer::tablist(
			array(
				array(
					'id'     => 'p1',
					'button' => 'b1',
					'title'  => 'Eins',
				),
				array(
					'id'     => 'p2',
					'button' => 'b2',
					'title'  => '<em>Zwei</em>',
				),
			),
			'p2',
			true
		);

		self::assertStringStartsWith( '<div class="cf65-tabs__list" role="tablist" aria-orientation="vertical">', $html );
		self::assertStringContainsString( 'id="b1" aria-controls="p1" aria-selected="false" tabindex="-1"', $html );
		self::assertStringContainsString( 'id="b2" aria-controls="p2" aria-selected="true" tabindex="0"', $html );
		self::assertStringContainsString( "data-wp-context='{\"tab\":\"p2\"}'", $html );
		self::assertStringContainsString( '><em>Zwei</em></button>', $html );
		self::assertSame( 2, \substr_count( $html, 'role="tab"' ) );
	}

	public function test_expand_label_is_plain_text_with_fallback(): void {
		self::assertSame( 'Weiterlesen', ExpandRenderer::label( ' <b>Weiterlesen</b> ', 'Mehr' ) );
		self::assertSame( 'Mehr', ExpandRenderer::label( '', 'Mehr' ) );
		self::assertSame( 'Mehr', ExpandRenderer::label( array( 'x' ), 'Mehr' ) );
		self::assertSame( 100, \mb_strlen( ExpandRenderer::label( \str_repeat( 'ä', 300 ), 'Mehr' ) ) );
	}

	public function test_expand_button_with_and_without_less_label(): void {
		$both = ExpandRenderer::button( 'c1', 'Mehr', 'Weniger' );
		self::assertStringContainsString( 'aria-controls="c1" aria-expanded="false"', $both );
		self::assertStringContainsString( '<span class="cf65-expand__less" hidden data-wp-bind--hidden="!context.expanded">Weniger</span>', $both );
		self::assertStringNotContainsString( 'data-wp-bind--hidden="context.expanded" data-wp-on', $both );

		$once = ExpandRenderer::button( 'c1', 'Mehr & mehr', null );
		self::assertStringContainsString( ' data-wp-bind--hidden="context.expanded"', $once );
		self::assertStringEndsWith( '>Mehr &amp; mehr</button>', $once );
	}
}
