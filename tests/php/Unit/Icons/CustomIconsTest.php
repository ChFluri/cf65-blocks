<?php
/**
 * Tests für eigene Icons und den SVG-Import.
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Icons;

use Brain\Monkey\Functions;
use Cf65\Blocks\Icons\CustomIcons;
use Cf65\Blocks\Icons\IconLibrary;
use Cf65\Blocks\Icons\IconRenderer;
use Cf65\Blocks\Icons\SvgImporter;
use Cf65\Blocks\Tests\Unit\TestCase;

final class CustomIconsTest extends TestCase {

	protected function setUp(): void {
		parent::setUp();
		Functions\when( '__' )->returnArg();
		Functions\when( 'esc_attr' )->alias( static fn ( string $text ): string => \htmlspecialchars( $text, ENT_QUOTES, 'UTF-8' ) );
	}

	/**
	 * Importiert und rendert ein SVG.
	 *
	 * @param string $svg Inhalt.
	 */
	private function render( string $svg ): string {
		$icon = SvgImporter::parse( $svg );
		self::assertIsArray( $icon, \is_string( $icon ) ? $icon : '' );
		Functions\when( 'get_option' )->justReturn( array( 'custom-test' => array( 't' => 'f' ) + $icon ) );
		return IconLibrary::svg( 'custom-test' );
	}

	public function test_fill_icon(): void {
		self::assertSame(
			'<svg class="cf65-icon" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true" focusable="false"><path d="M1 2 L3e5 4Z" fill-rule="evenodd"></path></svg>',
			$this->render( "<?xml version=\"1.0\"?><!DOCTYPE svg PUBLIC \"-//W3C//DTD SVG 1.1//EN\" \"x.dtd\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 -960 960 960\"><title>x</title><path fill-rule=\"evenodd\" d=\"M1 2\n L3e+5 4Z\"/></svg>" )
		);
	}

	public function test_stroke_icon_inherits_from_root_and_groups(): void {
		$svg = $this->render( '<svg xmlns="http://www.w3.org/2000/svg" width="24px" height="24" fill="none" stroke="currentColor" stroke-width="1.50" stroke-linecap="round"><g transform="translate(1 2)" opacity=".5"><circle cx="1" cy="2" r="3" transform="rotate(45)"/></g><path d="M0 0h24v24H0z" stroke="none"/></svg>' );

		self::assertStringContainsString( 'viewBox="0 0 24 24"', $svg );
		self::assertStringContainsString( '<circle cx="1" cy="2" r="3" fill="none" opacity="0.5" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" transform="translate(1 2) rotate(45)"></circle></svg>', $svg );
		// Unsichtbare Hilfsfläche entfällt.
		self::assertStringNotContainsString( '<path', $svg );
	}

	public function test_css_classes_and_inline_styles(): void {
		$svg = $this->render( '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><defs><style>.a,.b{fill:none;stroke:#E00;stroke-width:2px}.c{display:none}</style></defs><path class="a" d="M1 1"/><path class="a" style="fill:#e00;stroke:none" d="M2 2"/><path class="c" d="M3 3"/></svg>' );

		self::assertStringContainsString( '<path d="M1 1" fill="none" stroke="currentColor" stroke-width="2"></path><path d="M2 2"></path></svg>', $svg );
	}

	public function test_counts_colors(): void {
		$one = SvgImporter::parse( '<svg viewBox="0 0 9 9"><path d="M1 1"/><path fill="#000" d="M1 1"/></svg>' );
		$two = SvgImporter::parse( '<svg viewBox="0 0 9 9"><path d="M1 1"/><path fill="#fff" d="M1 1"/></svg>' );

		self::assertSame( 1, \is_array( $one ) ? $one['colors'] : 0 );
		self::assertSame( 2, \is_array( $two ) ? $two['colors'] : 0 );
	}

	public function test_active_content_never_reaches_the_output(): void {
		$svg = $this->render( '<svg xmlns="http://www.w3.org/2000/svg" xmlns:x="urn:x" viewBox="0 0 9 9" onload="alert(1)"><defs><script>alert(1)</script></defs><x:script>alert(1)</x:script><path d="M1 1" onclick="alert(1)" fill="url(https://evil.test/#a)" style="stroke:url(javascript:alert(1));fill-rule:evenodd&quot; onload=&quot;x"/></svg>' );

		self::assertSame( '<svg class="cf65-icon" viewBox="0 0 9 9" fill="currentColor" aria-hidden="true" focusable="false"><path d="M1 1" stroke="currentColor"></path></svg>', $svg );
	}

	public function test_rejects_unsafe_or_unsupported_files(): void {
		$bad = array(
			'',
			'kein svg',
			'<html></html>',
			'<svg viewBox="0 0 9 9"><path d="M1 1"></svg>',
			'<!DOCTYPE svg [<!ENTITY x SYSTEM "file:///etc/passwd">]><svg viewBox="0 0 9 9"><path d="&x;"/></svg>',
			(string) \mb_convert_encoding( '<?xml version="1.0" encoding="UTF-16"?><!DOCTYPE svg [<!ENTITY x "M1 1">]><svg viewBox="0 0 9 9"><path d="&x;"/></svg>', 'UTF-16' ),
			'<svg viewBox="0 0 9 9"><script>alert(1)</script><path d="M1 1"/></svg>',
			'<svg viewBox="0 0 9 9"><foreignObject/><path d="M1 1"/></svg>',
			'<svg viewBox="0 0 9 9"><use href="https://evil.test/a.svg#b"/></svg>',
			'<svg viewBox="0 0 9 9"><image href="https://evil.test/a.png"/></svg>',
			'<svg viewBox="0 0 9 9"><text>a</text></svg>',
			'<svg viewBox="0 0 9 9"><path d="M1 1&quot;&gt;&lt;script&gt;"/></svg>',
			'<svg viewBox="0 0 9 9"><path transform="url(x)" d="M1 1"/></svg>',
			'<svg viewBox="0 0 9 9"></svg>',
			'<svg><path d="M1 1"/></svg>',
			'<svg viewBox="0 0 0 9"><path d="M1 1"/></svg>',
			'<svg viewBox="0 0 9 9"><path d="M1 1"/>' . \str_repeat( ' ', SvgImporter::MAX_BYTES ) . '</svg>',
			'<svg viewBox="0 0 9 9">' . \str_repeat( '<path d="M1 1"/>', 201 ) . '</svg>',
		);
		foreach ( $bad as $index => $svg ) {
			self::assertIsString( SvgImporter::parse( $svg ), (string) $index );
		}
	}

	public function test_manipulated_option_stays_harmless(): void {
		Functions\when( 'get_option' )->justReturn(
			array(
				'custom-a' => array(
					't' => 'f',
					'v' => '0 0 9 9" onload="x',
					'e' => array(
						array( 'script', array( 'd' => 'alert' ) ),
						array(
							'path',
							array(
								'd'         => 'M1 1',
								'fill'      => 'url(https://evil.test)',
								'onclick'   => 'alert',
								'transform' => '"><script>',
							),
						),
					),
				),
				'star'     => array( 'e' => array() ),
				'custom-b' => 'x',
			)
		);

		self::assertSame( array( 'custom-a' ), \array_keys( CustomIcons::all() ) );
		self::assertSame( '<svg class="cf65-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M1 1"></path></svg>', IconLibrary::svg( 'custom-a' ) );
		self::assertFalse( IconLibrary::has( 'custom-b' ) );
	}

	public function test_deleted_icon_uses_fallback_of_parent(): void {
		Functions\when( 'get_option' )->justReturn( false );
		$html = '<span class="cf65-icon-slot"></span>';
		$slot = array(
			array(
				'position' => 29,
				'icon'     => 'custom-weg',
			),
		);

		self::assertSame( $html, IconRenderer::fill( $html, $slot, null ) );
		self::assertStringContainsString( IconLibrary::svg( 'check' ), IconRenderer::fill( $html, $slot, 'check' ) );
	}

	public function test_unique_name(): void {
		Functions\when( 'sanitize_title' )->alias( static fn ( string $text ): string => \strtolower( \str_replace( ' ', '-', $text ) ) );

		self::assertSame( 'custom-mein-logo', CustomIcons::unique_name( 'Mein Logo', array() ) );
		self::assertSame( 'custom-logo-3', CustomIcons::unique_name( 'logo', array( 'custom-logo', 'custom-logo-2' ) ) );
		self::assertSame( 'custom-icon', CustomIcons::unique_name( '日本', array() ) );
		self::assertTrue( CustomIcons::is_name( CustomIcons::unique_name( \str_repeat( 'a', 300 ), array() ) ) );
	}
}
