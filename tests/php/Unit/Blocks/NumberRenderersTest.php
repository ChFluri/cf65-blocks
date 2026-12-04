<?php
/**
 * Tests für die reinen Teile von RevealRenderer (Count Up, Fortschritt) und
 * CountdownRenderer. Direktiven und das Rendern im echten WordPress prüfen
 * die E2E-Tests.
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Blocks;

use Brain\Monkey\Functions;
use Cf65\Blocks\Blocks\CountdownRenderer;
use Cf65\Blocks\Blocks\RevealRenderer;
use Cf65\Blocks\Tests\Unit\TestCase;

final class NumberRenderersTest extends TestCase {

	protected function setUp(): void {
		parent::setUp();
		$escape = static fn ( string $text ): string => \htmlspecialchars( $text, ENT_QUOTES, 'UTF-8' );
		Functions\when( 'esc_html' )->alias( $escape );
		Functions\when( 'wp_strip_all_tags' )->alias( static fn ( string $text ): string => \strip_tags( $text ) );
		Functions\when( '__' )->returnArg( 1 );
	}

	public function test_count_up_doubles_content_for_screen_readers(): void {
		self::assertSame(
			'<p class="cf65-count-up"><span class="cf65-count" aria-hidden="true">CHF <strong>1&#8217;200</strong>+</span><span class="cf65-sr-only">CHF 1’200+</span></p>',
			RevealRenderer::count_up_markup( '<p class="cf65-count-up">CHF <strong>1&#8217;200</strong>+</p>' )
		);
	}

	public function test_count_up_without_digit_or_paragraph_is_unchanged(): void {
		self::assertNull( RevealRenderer::count_up_markup( '<p class="cf65-count-up">viele</p>' ) );
		self::assertNull( RevealRenderer::count_up_markup( '<div>12</div>' ) );
	}

	public function test_progress_value_is_split_once(): void {
		$html = '<div><span class="cf65-progress-bar__value cf65-sr-only">75 %</span><span class="cf65-progress-bar__value">x</span></div>';
		self::assertSame(
			'<div><span class="cf65-progress-bar__value cf65-sr-only"><span class="cf65-count" aria-hidden="true">75 %</span><span class="cf65-sr-only">75 %</span></span><span class="cf65-progress-bar__value">x</span></div>',
			RevealRenderer::progress_markup( $html )
		);
		self::assertNull( RevealRenderer::progress_markup( '<div>75 %</div>' ) );
	}

	public function test_context_clamps_count_up_values(): void {
		self::assertSame(
			array(
				'shown'    => false,
				'from'     => 100,
				'duration' => 3000,
			),
			RevealRenderer::context( 'cf65/count-up', array( 'start' => 100, 'duration' => 3 ) )
		);
		self::assertSame(
			array(
				'shown'    => false,
				'from'     => 0,
				'duration' => 10000,
			),
			RevealRenderer::context( 'cf65/count-up', array( 'start' => '5', 'duration' => 99 ) )
		);
		self::assertSame( 1500, RevealRenderer::context( 'cf65/progress-bar', array( 'duration' => 5 ) )['duration'] );
	}

	public function test_countdown_target_in_site_timezone(): void {
		$zurich = new \DateTimeZone( 'Europe/Zurich' );
		self::assertSame( \strtotime( '2027-01-01T00:00:00+01:00' ), CountdownRenderer::target( '2027-01-01T00:00:00', $zurich ) );
		self::assertSame( \strtotime( '2027-07-01T09:30:00+02:00' ), CountdownRenderer::target( '2027-07-01T09:30', $zurich ) );
	}

	public function test_countdown_target_rejects_invalid_dates(): void {
		$utc = new \DateTimeZone( 'UTC' );
		self::assertNull( CountdownRenderer::target( null, $utc ) );
		self::assertNull( CountdownRenderer::target( '', $utc ) );
		self::assertNull( CountdownRenderer::target( '2027-02-30T10:00:00', $utc ) );
		self::assertNull( CountdownRenderer::target( '2027-01-01 10:00', $utc ) );
		self::assertNull( CountdownRenderer::target( '2027-01-01T10:00:00Z', $utc ) );
	}

	public function test_countdown_units_from_attributes(): void {
		self::assertSame( array( 'days', 'hours', 'minutes', 'seconds' ), CountdownRenderer::units( array() ) );
		self::assertSame(
			array( 'hours', 'minutes' ),
			CountdownRenderer::units(
				array(
					'showDays'    => false,
					'showSeconds' => false,
				)
			)
		);
		self::assertSame(
			array( 'days', 'hours', 'minutes', 'seconds' ),
			CountdownRenderer::units(
				array(
					'showDays'    => false,
					'showHours'   => false,
					'showMinutes' => false,
					'showSeconds' => false,
				)
			)
		);
	}

	public function test_countdown_split_matches_javascript(): void {
		self::assertSame(
			array(
				'days'    => 2,
				'hours'   => 3,
				'minutes' => 4,
				'seconds' => 5,
			),
			CountdownRenderer::split( 2 * 86400 + 3 * 3600 + 4 * 60 + 5, array( 'days', 'hours', 'minutes', 'seconds' ) )
		);
		self::assertSame(
			array(
				'hours'   => 51,
				'minutes' => 1,
			),
			CountdownRenderer::split( 2 * 86400 + 3 * 3600 + 61, array( 'hours', 'minutes' ) )
		);
		self::assertSame( array( 'seconds' => 0 ), CountdownRenderer::split( -5, array( 'seconds' ) ) );
	}

	public function test_countdown_formatting(): void {
		self::assertSame( '5', CountdownRenderer::pad( 'days', 5 ) );
		self::assertSame( '05', CountdownRenderer::pad( 'minutes', 5 ) );
		self::assertSame( 'Tag', CountdownRenderer::label( 'days', 1 ) );
		self::assertSame( 'Tage', CountdownRenderer::label( 'days', 0 ) );
		self::assertSame( 'Sekunden', CountdownRenderer::label( 'seconds', 2 ) );
		self::assertSame( 'zero', CountdownRenderer::expiry( 'boom' ) );
		self::assertSame( 'hide', CountdownRenderer::expiry( 'hide' ) );
		self::assertSame( 'Abgelaufen.', CountdownRenderer::expired_text( ' <b></b> ' ) );
		self::assertSame( 'Vorbei!', CountdownRenderer::expired_text( ' <em>Vorbei!</em> ' ) );
	}

	public function test_countdown_render_callback_only_for_countdown(): void {
		$renderer = new CountdownRenderer();
		self::assertArrayHasKey( 'render_callback', $renderer->add_render_callback( array(), array( 'name' => 'cf65/countdown' ) ) );
		self::assertSame( array(), $renderer->add_render_callback( array(), array( 'name' => 'cf65/expand' ) ) );
	}
}
