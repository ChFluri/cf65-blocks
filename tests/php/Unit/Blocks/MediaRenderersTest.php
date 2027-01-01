<?php
/**
 * Tests für die reinen Teile der Renderer von Carousel, Horizontal
 * Scroller und Video Popup. Das Setzen der Attribute
 * (WP_HTML_Tag_Processor) und die Interactivity-Direktiven prüfen die
 * E2E-Tests.
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Blocks;

use Brain\Monkey\Functions;
use Cf65\Blocks\Blocks\CarouselRenderer;
use Cf65\Blocks\Blocks\ScrollerRenderer;
use Cf65\Blocks\Blocks\VideoPopupRenderer;
use Cf65\Blocks\Tests\Unit\TestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class MediaRenderersTest extends TestCase {

	protected function setUp(): void {
		parent::setUp();
		$escape = static fn ( string $text ): string => \htmlspecialchars( $text, ENT_QUOTES, 'UTF-8' );
		Functions\when( '__' )->returnArg( 1 );
		Functions\when( 'esc_attr' )->alias( $escape );
		Functions\when( 'esc_attr__' )->alias( $escape );
		Functions\when( 'wp_strip_all_tags' )->alias( static fn ( string $text ): string => \strip_tags( $text ) );
		Functions\when( 'wp_interactivity_data_wp_context' )->alias(
			static fn ( array $context ): string => "data-wp-context='" . \json_encode( $context ) . "'"
		);
	}

	/**
	 * @return iterable<string, array{string, ?string, ?string}>
	 */
	public static function video_cases(): iterable {
		$json = \json_decode(
			(string) \file_get_contents( \dirname( __DIR__, 3 ) . '/fixtures/video/urls.json' ),
			true,
			512,
			JSON_THROW_ON_ERROR
		);
		foreach ( $json as $case ) {
			yield \json_encode( $case['url'] ) => array( $case['url'], $case['provider'], $case['embed'] );
		}
	}

	#[DataProvider( 'video_cases' )]
	public function test_video_url_shared_case( string $url, ?string $provider, ?string $embed ): void {
		$result = VideoPopupRenderer::parse( $url );
		self::assertSame( $provider, $result['provider'] ?? null );
		self::assertSame( $embed, $result['embed'] ?? null );
	}

	public function test_video_url_rejects_non_strings_and_too_long(): void {
		self::assertNull( VideoPopupRenderer::parse( null ) );
		self::assertNull( VideoPopupRenderer::parse( 'https://youtu.be/dQw4w9WgXcQ?x=' . \str_repeat( 'a', 2048 ) ) );
	}

	public function test_player_prefers_recognised_url_then_media_video(): void {
		self::assertSame(
			array(
				'kind' => 'iframe',
				'src'  => 'https://player.vimeo.com/video/76979871?autoplay=1&dnt=1',
			),
			VideoPopupRenderer::player(
				array(
					'videoUrl' => 'https://vimeo.com/76979871',
					'mediaId'  => 7,
				)
			)
		);

		Functions\when( 'get_post_mime_type' )->justReturn( 'video/mp4' );
		Functions\when( 'wp_get_attachment_url' )->justReturn( 'https://example.org/wp-content/uploads/film.mp4' );
		self::assertSame(
			array(
				'kind' => 'video',
				'src'  => 'https://example.org/wp-content/uploads/film.mp4',
			),
			VideoPopupRenderer::player(
				array(
					'videoUrl' => 'https://manipuliert.example/x.mp4',
					'mediaId'  => 7,
				)
			)
		);
		self::assertNull( VideoPopupRenderer::player( array( 'videoUrl' => 'https://example.org/film' ) ) );
		self::assertNull( VideoPopupRenderer::player( array( 'mediaId' => '7' ) ) );
	}

	public function test_player_rejects_media_that_is_no_video(): void {
		Functions\when( 'get_post_mime_type' )->justReturn( 'image/jpeg' );
		Functions\when( 'wp_get_attachment_url' )->justReturn( 'https://example.org/bild.jpg' );
		self::assertNull( VideoPopupRenderer::player( array( 'mediaId' => 7 ) ) );
	}

	public function test_player_accepts_uploaded_file_without_media_id(): void {
		Functions\when( 'wp_get_upload_dir' )->justReturn( array( 'baseurl' => 'https://example.org/wp-content/uploads' ) );
		Functions\when( 'set_url_scheme' )->returnArg( 1 );
		$file = 'http://example.org/wp-content/uploads/2024/05/film.mp4';
		self::assertSame(
			array(
				'kind' => 'video',
				'src'  => $file,
			),
			VideoPopupRenderer::player( array( 'videoUrl' => $file ) )
		);
		foreach ( array(
			'https://fremd.example/wp-content/uploads/film.mp4',
			'https://example.org.fremd.example/wp-content/uploads/film.mp4',
			'https://example.org/wp-content/uploads-alt/film.mp4',
			'https://example.org/wp-content/uploads/../film.mp4',
			'https://example.org/wp-content/uploads/film.html',
			'https://example.org/wp-content/uploads/film.html?x=.mp4',
			"https://example.org/wp-content/uploads/film.mp4\n",
			'javascript:alert(1)//.mp4',
			null,
		) as $url ) {
			self::assertNull( VideoPopupRenderer::uploaded_video( $url ), (string) $url );
		}
	}

	public function test_video_options_only_contain_changes(): void {
		self::assertSame( array(), VideoPopupRenderer::options( array() ) );
		self::assertSame(
			array(),
			VideoPopupRenderer::options(
				array(
					'videoLoop'     => 'true',
					'videoDownload' => 0,
				)
			)
		);
		self::assertSame(
			array(
				'loop'         => true,
				'noDownload'   => true,
				'noFullscreen' => true,
			),
			VideoPopupRenderer::options(
				array(
					'videoLoop'       => true,
					'videoDownload'   => false,
					'videoFullscreen' => false,
				)
			)
		);
	}

	public function test_video_dialog_escapes_label(): void {
		$html = VideoPopupRenderer::dialog( 'Film "A" <b>' );
		self::assertStringStartsWith( '<dialog class="cf65-video-popup__dialog" aria-label="Film &quot;A&quot; &lt;b&gt;"', $html );
		self::assertStringContainsString( '<div class="cf65-video-popup__frame"></div>', $html );
		self::assertSame( 'Video abspielen', VideoPopupRenderer::label( '  ' ) );
		self::assertSame( 'Film', VideoPopupRenderer::label( '<em>Film</em>' ) );
	}

	public function test_carousel_label_falls_back_and_is_plain_text(): void {
		self::assertSame( 'Carousel', CarouselRenderer::label( '' ) );
		self::assertSame( 'Carousel', CarouselRenderer::label( null ) );
		self::assertSame( 'Kunden', CarouselRenderer::label( '<b>Kunden</b>' ) );
		self::assertSame( 100, \mb_strlen( CarouselRenderer::label( \str_repeat( 'ä', 150 ) ) ) );
	}

	public function test_carousel_controls(): void {
		self::assertSame( '', CarouselRenderer::controls( 'spur', 1, true, true ) );
		self::assertSame( '', CarouselRenderer::controls( 'spur', 3, false, false ) );

		$html = CarouselRenderer::controls( 'spur', 3, true, true );
		self::assertSame( 3, \substr_count( $html, 'class="cf65-carousel__dot"' ) );
		self::assertSame( 1, \substr_count( $html, 'aria-current="true"' ) );
		self::assertStringContainsString( "data-wp-context='{\"index\":2}'", $html );
		self::assertStringContainsString( 'aria-label="Folie 3"', $html );
		self::assertMatchesRegularExpression( '#is-prev"[^>]*aria-disabled="true"#', $html );
		self::assertMatchesRegularExpression( '#is-next"[^>]*aria-disabled="false"#', $html );

		$dots = CarouselRenderer::controls( 'spur', 2, false, true );
		self::assertStringNotContainsString( 'cf65-carousel__arrow', $dots );
		$arrows = CarouselRenderer::controls( 'spur', 2, true, false );
		self::assertStringNotContainsString( 'cf65-carousel__dots', $arrows );
		self::assertSame( 2, \substr_count( $arrows, 'aria-controls="spur"' ) );
	}

	public function test_carousel_classes_shared_cases(): void {
		$cases = \json_decode( (string) \file_get_contents( \dirname( __DIR__, 3 ) . '/fixtures/carousel/classes.json' ), true, 512, JSON_THROW_ON_ERROR );
		foreach ( $cases as $case ) {
			self::assertSame( $case['classes'], CarouselRenderer::classes( $case['attributes'] ) );
		}
	}

	public function test_carousel_context(): void {
		self::assertSame(
			array(
				'current' => 0,
				'count'   => 4,
				'last'    => 3,
			),
			CarouselRenderer::context( array(), 4 )
		);
		$several = CarouselRenderer::context(
			array(
				'slidesToShow' => array(
					'desktop' => '3',
					'mobile'  => '1',
				),
				'loop'         => true,
			),
			4
		);
		self::assertSame( 1, $several['last'] );
		self::assertTrue( $several['loop'] );
		self::assertArrayNotHasKey( 'playing', $several );

		$auto = CarouselRenderer::context(
			array(
				'transition'    => 'fade',
				'slidesToShow'  => array( 'desktop' => '3' ),
				'autoplay'      => true,
				'autoplaySpeed' => '2.5',
			),
			4
		);
		self::assertSame( 3, $auto['last'] );
		self::assertSame( 2500, $auto['speed'] );
		self::assertTrue( $auto['loop'] );
		self::assertTrue( $auto['fade'] );
	}

	public function test_carousel_visible_and_speed_bounds(): void {
		self::assertNull( CarouselRenderer::visible( array( 'slidesToShow' => '3' ) ) );
		self::assertNull( CarouselRenderer::visible( array( 'slidesToShow' => array() ) ) );
		self::assertNull( CarouselRenderer::visible( array( 'slidesToShow' => array( 'desktop' => 'x' ) ) ) );
		self::assertSame( 1, CarouselRenderer::visible( array( 'slidesToShow' => array( 'tablet' => '2' ) ) ) );
		self::assertSame( 4000, CarouselRenderer::speed( null ) );
		self::assertSame( 1000, CarouselRenderer::speed( '0' ) );
		self::assertSame( 60000, CarouselRenderer::speed( '9999' ) );
	}

	public function test_carousel_controls_with_autoplay_loop_and_several_slides(): void {
		$context = CarouselRenderer::context(
			array(
				'autoplay'     => true,
				'slidesToShow' => array( 'desktop' => '2' ),
			),
			3
		);
		$html    = CarouselRenderer::controls( 'spur', 3, true, true, $context, '<svg class="eigenes"></svg>' );
		self::assertStringContainsString( 'cf65-carousel__toggle', $html );
		self::assertSame( 1, \substr_count( $html, ' hidden ' ) );
		self::assertSame( 2, \substr_count( $html, 'class="eigenes"' ) );
		self::assertStringNotContainsString( 'aria-disabled="true"', $html );

		// Die Pause bleibt auch ohne Pfeile und Punkte.
		$pause = CarouselRenderer::controls( 'spur', 3, false, false, $context );
		self::assertStringContainsString( 'cf65-carousel__toggle', $pause );
		self::assertStringNotContainsString( 'cf65-carousel__dot"', $pause );
	}

	public function test_scroller_classes_shared_cases(): void {
		$cases = \json_decode( (string) \file_get_contents( \dirname( __DIR__, 3 ) . '/fixtures/scroller/classes.json' ), true, 512, JSON_THROW_ON_ERROR );
		foreach ( $cases as $case ) {
			self::assertSame( $case['classes'], ScrollerRenderer::classes( $case['attributes'] ) );
		}
	}

	public function test_scroller_label_and_arrows(): void {
		self::assertSame( '', ScrollerRenderer::label( '  ' ) );
		self::assertSame( 'Neu', ScrollerRenderer::label( '<i>Neu</i>' ) );

		$html = ScrollerRenderer::arrows( 'spur"x' );
		self::assertSame( 2, \substr_count( $html, 'aria-controls="spur&quot;x"' ) );
		self::assertStringContainsString( 'data-wp-bind--aria-disabled="context.start"', $html );
		self::assertStringContainsString( 'data-wp-bind--aria-disabled="context.end"', $html );
	}
}
