<?php
/**
 * Tests für Hintergrundvideo und Hintergrund pro Gerät.
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Advanced;

use Brain\Monkey\Functions;
use Cf65\Blocks\Advanced\AdvancedRenderer;
use Cf65\Blocks\Advanced\BackgroundVideo;
use Cf65\Blocks\Security\AttributeGuard;
use Cf65\Blocks\Security\CapabilityGuard;
use Cf65\Blocks\Styles\CssGenerator;
use Cf65\Blocks\Tests\Unit\Security\BlockTypes;
use Cf65\Blocks\Tests\Unit\TestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class BackgroundVideoTest extends TestCase {

	/**
	 * Gemeinsame Fälle mit src/advanced/test/background-video.test.js.
	 *
	 * @return iterable<array{mixed, mixed}>
	 */
	public static function cases(): iterable {
		return \json_decode( (string) \file_get_contents( \dirname( __DIR__, 3 ) . '/fixtures/advanced/background-video.json' ), true );
	}

	#[DataProvider( 'cases' )]
	public function test_sanitize( mixed $input, mixed $expected ): void {
		self::assertSame( $expected, BackgroundVideo::sanitize( $input ) );
	}

	public function test_decoration_adds_silent_video_and_pause_button(): void {
		Functions\stubTranslationFunctions();
		Functions\stubEscapeFunctions();

		$result = AdvancedRenderer::decoration(
			'cf65/hero',
			array(
				'cf65BackgroundVideo' => array(
					'url'        => 'https://example.org/film.mp4',
					'hideMobile' => true,
				),
			)
		);

		self::assertNotNull( $result );
		self::assertSame( array( 'cf65-has-bg-video' ), $result['classes'] );
		self::assertStringContainsString( '<video class="cf65-bg-video is-hidden-mobile cf65-bg-video__media" src="https://example.org/film.mp4" muted loop playsinline', $result['append'] );
		self::assertStringContainsString( ' hidden data-pause="Hintergrundvideo anhalten"', $result['append'] );
		self::assertNull( AdvancedRenderer::decoration( 'cf65/hero', array( 'cf65BackgroundVideo' => array( 'url' => '/seite/' ) ) ) );
	}

	public function test_overlay_class_for_every_overlay_colour(): void {
		foreach ( array( 'styleOverlayColor', 'styleOverlayColorHover', 'styleOverlayColor2' ) as $attr ) {
			$result = AdvancedRenderer::decoration( 'cf65/card', array( $attr => '#000000' ) );
			self::assertSame( array( 'cf65-has-overlay' ), $result['classes'] ?? null, $attr );
		}
	}

	public function test_guard_keeps_images_per_device(): void {
		$guard = new AttributeGuard( new CapabilityGuard( static fn (): bool => true ), BlockTypes::resolver() );

		self::assertSame(
			array(
				'styleBackgroundImages' => array(
					'mobile' => array(
						'url' => '/klein.jpg',
						'id'  => 3,
					),
				),
			),
			$guard->sanitize_attributes(
				'cf65/hero',
				array(
					'styleBackgroundImages' => array(
						'tablet' => array( 'url' => 'javascript:alert(1)' ),
						'mobile' => array(
							'url' => '/klein.jpg',
							'id'  => 3,
							'x'   => 1,
						),
						'uhr'    => array( 'url' => '/a.jpg' ),
					),
					'cf65BackgroundVideo'   => array( 'url' => 'https://vimeo.com/1' ),
				)
			)
		);
	}

	public function test_css_for_gradient_and_images_per_device(): void {
		$css = ( new CssGenerator() )->generate(
			'abcd1234',
			BlockTypes::all()['cf65/hero']['supports']['cf65']['styles'],
			array(
				'styleBackgroundColor'      => '#111111',
				'styleBackgroundColor2'     => '#222222',
				'styleBackgroundAngle'      => '90deg',
				'styleBackgroundImage'      => array( 'url' => '/gross.jpg' ),
				'styleBackgroundImages'     => array( 'mobile' => array( 'url' => '/klein.jpg' ) ),
				'styleBackgroundAttachment' => array(
					'desktop' => 'fixed',
					'tablet'  => 'scroll',
				),
			)
		);

		self::assertSame(
			'.cf65-abcd1234{background-color:#111111;--cf65-bg-angle:180deg;background-image:linear-gradient(var(--cf65-bg-angle),transparent,#222222);--cf65-bg-angle:90deg;background-image:url(/gross.jpg);background-attachment:fixed}'
			. '@media (max-width:1024px){.cf65-abcd1234{background-attachment:scroll}}'
			. '@media (max-width:767px){.cf65-abcd1234{background-image:url(/klein.jpg)}}',
			$css
		);
	}
}
