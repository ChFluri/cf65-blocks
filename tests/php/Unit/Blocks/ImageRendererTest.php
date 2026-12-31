<?php
/**
 * Tests für die reinen Teile des Bild-Renderers. Das Zusammenspiel mit
 * WordPress prüft tests/e2e/specs/image.spec.js.
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Blocks;

use Brain\Monkey\Functions;
use Cf65\Blocks\Blocks\ImageRenderer;
use Cf65\Blocks\Tests\Unit\TestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class ImageRendererTest extends TestCase {

	protected function setUp(): void {
		parent::setUp();
		$escape = static fn ( string $text ): string => \htmlspecialchars( $text, ENT_QUOTES, 'UTF-8' );
		Functions\when( '__' )->returnArg( 1 );
		Functions\when( 'esc_attr' )->alias( $escape );
		Functions\when( 'esc_url' )->alias( $escape );
		Functions\when( 'esc_attr__' )->alias( $escape );
	}

	/**
	 * @return array<mixed>
	 */
	private static function json( string $path ): array {
		return (array) \json_decode( (string) \file_get_contents( \dirname( __DIR__, 4 ) . $path ), true, 512, JSON_THROW_ON_ERROR );
	}

	/**
	 * @return iterable<string, array{array<mixed>, bool}>
	 */
	public static function frame_cases(): iterable {
		foreach ( self::json( '/tests/fixtures/image/frame.json' ) as $case ) {
			yield $case['name'] => array( $case['attributes'], $case['expected'] );
		}
	}

	/**
	 * @param array<mixed> $attributes Attribute.
	 */
	#[DataProvider( 'frame_cases' )]
	public function test_needs_frame_shared_case( array $attributes, bool $expected ): void {
		$names = self::json( '/src/blocks/image/block.json' )['supports']['cf65']['frame'];
		self::assertSame( $expected, ImageRenderer::needs_frame( $attributes, $names ) );
		self::assertFalse( ImageRenderer::needs_frame( $attributes, null ) );
	}

	public function test_frame_wraps_only_the_image(): void {
		$image = '<img src="/a.jpg" alt="a > b"/>';
		self::assertSame(
			'<figure><a href="/x"><span class="cf65-image__frame">' . $image . '</span></a><figcaption><img src="/b.png"></figcaption></figure>',
			ImageRenderer::add_frame( '<figure><a href="/x">' . $image . '</a><figcaption><img src="/b.png"></figcaption></figure>' )
		);
	}

	public function test_lightbox_links_the_framed_image_and_escapes(): void {
		$framed = ImageRenderer::add_frame( '<figure><img src="/a.jpg" alt=""/></figure>' );
		$html   = ImageRenderer::add_lightbox( $framed, '/gross.jpg?a=1&b="', 'Berg "A"' );
		self::assertStringContainsString( 'href="/gross.jpg?a=1&amp;b=&quot;"', $html );
		self::assertStringContainsString( 'aria-label="Bild vergrössern: Berg &quot;A&quot;"', $html );
		self::assertStringContainsString( 'data-wp-on--click="actions.open"><span class="cf65-image__frame"><img src="/a.jpg" alt=""/></span></a><dialog', $html );
		self::assertStringEndsWith( '</dialog></figure>', $html );
	}

	public function test_lightbox_without_image_changes_nothing(): void {
		self::assertSame( '<figure></figure>', ImageRenderer::add_lightbox( '<figure></figure>', '/a.jpg', '' ) );
	}

	public function test_module_is_detached_only_from_the_image_block(): void {
		$settings = array( 'view_script_module_ids' => array( 'x' ) );
		$renderer = new ImageRenderer();
		self::assertSame( array(), $renderer->detach_module( $settings, array( 'name' => 'cf65/image' ) )['view_script_module_ids'] );
		self::assertSame( $settings, $renderer->detach_module( $settings, array( 'name' => 'cf65/tabs' ) ) );
	}
}
