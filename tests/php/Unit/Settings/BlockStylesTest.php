<?php
/**
 * Tests für Block-Stile.
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Settings;

use Brain\Monkey\Functions;
use Cf65\Blocks\Settings\BlockStyles;
use Cf65\Blocks\Styles\CssGenerator;
use Cf65\Blocks\Styles\StyleRenderer;
use Cf65\Blocks\Tests\Unit\Security\BlockTypes;
use Cf65\Blocks\Tests\Unit\TestCase;

final class BlockStylesTest extends TestCase {

	public function test_merge_values(): void {
		$json = (string) \file_get_contents( \dirname( __DIR__, 3 ) . '/fixtures/styles/merge.json' );
		foreach ( \json_decode( $json, true, 512, JSON_THROW_ON_ERROR )['cases'] as $case ) {
			self::assertSame( $case['merged'], BlockStyles::merge_values( $case['block'], $case['style'] ), $case['name'] );
		}
	}

	public function test_style_attributes_exclude_content(): void {
		$names = BlockStyles::style_attributes( BlockTypes::all()['cf65/heading']['supports']['cf65']['styles'] );
		self::assertContains( 'textColor', $names );
		self::assertContains( 'styleMarginTop', $names );
		self::assertNotContains( 'styleBackgroundImage', $names );
		self::assertNotContains( 'styleRotate', $names );
	}

	public function test_rendered_css_uses_the_style(): void {
		Functions\when( 'get_option' )->justReturn(
			array(
				'kaputt',
				array(
					// Nur Ziffern: darf kein Zahlenschlüssel werden.
					'id'         => '12345678',
					'block'      => 'cf65/text',
					'name'       => 'Rot',
					'attributes' => array(
						'textColor' => '#ff0000',
						'boese'     => 'red;}</style>',
					),
				),
			)
		);
		Functions\when( 'wp_style_is' )->justReturn( true );
		Functions\when( 'wp_enqueue_style' )->justReturn( null );
		$css = array();
		Functions\when( 'wp_add_inline_style' )->alias(
			static function ( string $handle, string $data ) use ( &$css ): void {
				$css[] = $data;
			}
		);
		$map      = array(
			array(
				'attr'     => 'textColor',
				'property' => 'color',
				'type'     => 'color',
			),
		);
		$renderer = new StyleRenderer( new CssGenerator(), static fn (): array => $map );
		foreach (
			array(
				array( 'uniqueId' => 'aaaa1111', 'cf65Style' => '12345678' ),
				array( 'uniqueId' => 'bbbb1111', 'cf65Style' => '12345678', 'textColor' => '#00ff00' ),
				array( 'uniqueId' => 'cccc1111', 'cf65Style' => 'geloescht' ),
			) as $attrs
		) {
			$renderer->render( '<p></p>', array( 'blockName' => 'cf65/text', 'attrs' => $attrs ) );
		}
		self::assertSame( array( '.cf65-aaaa1111{color:#ff0000}', '.cf65-bbbb1111{color:#00ff00}' ), $css );
	}
}
