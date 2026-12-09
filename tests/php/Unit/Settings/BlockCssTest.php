<?php
/**
 * Tests für CSS pro Blocktyp.
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Settings;

use Brain\Monkey\Functions;
use Cf65\Blocks\Settings\BlockCss;
use Cf65\Blocks\Styles\CssGenerator;
use Cf65\Blocks\Styles\StyleRenderer;
use Cf65\Blocks\Tests\Unit\TestCase;

final class BlockCssTest extends TestCase {

	public function test_sanitize_keeps_only_cf65_blocks_with_valid_text(): void {
		self::assertSame(
			array(
				'cf65/button'  => 'a { color: red }',
				'cf65/heading' => '& { margin: 0 }',
			),
			BlockCss::sanitize(
				array(
					'cf65/heading'   => '& { margin: 0 }',
					'core/paragraph' => 'p { color: red }',
					'cf65/<x>'       => 'a {}',
					'cf65/button'    => 'a { color: red }',
					'cf65/text'      => "a { color: red }\x00",
					'cf65/image'     => '   ',
					'cf65/map'       => array( 'a' ),
					'cf65/hero'      => \str_repeat( 'a', 20001 ),
				)
			)
		);
		self::assertSame( array(), BlockCss::sanitize( 'kaputt' ) );
	}

	public function test_css_is_scoped_to_the_block_type(): void {
		Functions\expect( 'get_option' )->once()->andReturn(
			array(
				'cf65/heading' => "& { margin: 0 }\na { color: red }\n@import url(https://evil.test/x.css);\n+ p { color: red }\n& + p { color: red }",
			)
		);

		self::assertSame( '.wp-block-cf65-heading', BlockCss::scope( 'cf65/heading' ) );
		self::assertSame( '.wp-block-cf65-heading{margin:0}.wp-block-cf65-heading a{color:red}', BlockCss::css( 'cf65/heading' ) );
		// Pro Anfrage nur einmal gelesen.
		self::assertSame( '', BlockCss::css( 'cf65/text' ) );
		self::assertSame( '', BlockCss::css( 'core/paragraph' ) );
	}

	public function test_renderer_prints_type_css_once_before_instance_css(): void {
		Functions\when( 'get_option' )->alias(
			static fn ( string $name ): array => BlockCss::OPTION === $name ? array( 'cf65/heading' => '& { color: blue }' ) : array()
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

		foreach ( array( 'abcd1234', 'abcd5678' ) as $id ) {
			$renderer->render(
				'<h2></h2>',
				array(
					'blockName' => 'cf65/heading',
					'attrs'     => array(
						'uniqueId'  => $id,
						'textColor' => '#ff0000',
					),
				)
			);
		}

		self::assertSame(
			array( '.wp-block-cf65-heading{color:blue}', '.cf65-abcd1234{color:#ff0000}', '.cf65-abcd5678{color:#ff0000}' ),
			$css
		);
	}

	public function test_editor_gets_css_of_all_types(): void {
		Functions\when( 'is_admin' )->justReturn( true );
		Functions\when( 'get_option' )->justReturn(
			array(
				'cf65/text'    => 'a { color: red }',
				'cf65/heading' => '& { margin: 0 }',
			)
		);
		Functions\expect( 'wp_register_style' )->once();
		Functions\expect( 'wp_add_inline_style' )->once()->with( BlockCss::EDITOR_HANDLE, '.wp-block-cf65-heading{margin:0}.wp-block-cf65-text a{color:red}' );
		Functions\expect( 'wp_enqueue_style' )->once()->with( BlockCss::EDITOR_HANDLE );

		( new BlockCss() )->enqueue_editor();
	}

	public function test_frontend_gets_no_editor_css(): void {
		Functions\when( 'is_admin' )->justReturn( false );
		Functions\expect( 'wp_enqueue_style' )->never();

		( new BlockCss() )->enqueue_editor();
	}
}
