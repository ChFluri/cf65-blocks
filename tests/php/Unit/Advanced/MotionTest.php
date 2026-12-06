<?php
/**
 * Tests für Motion Effects (gemeinsame Fälle mit src/advanced/motion.js).
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Advanced;

use Cf65\Blocks\Advanced\Motion;
use Cf65\Blocks\Tests\Unit\TestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class MotionTest extends TestCase {

	/**
	 * @return iterable<string, array{mixed, mixed, mixed}>
	 */
	public static function shared_cases(): iterable {
		$json = file_get_contents( dirname( __DIR__, 3 ) . '/fixtures/motion/cases.json' );
		self::assertIsString( $json );
		$data = json_decode( $json, true, 512, JSON_THROW_ON_ERROR );
		self::assertIsArray( $data );
		foreach ( $data['cases'] as $case ) {
			yield $case['name'] => array( $case['input'], $case['sanitized'], $case['output'] );
		}
	}

	#[DataProvider( 'shared_cases' )]
	public function test_shared_case( mixed $input, mixed $sanitized, mixed $output ): void {
		self::assertSame( $sanitized, Motion::sanitize( $input ) );
		self::assertSame( $output, Motion::output( $input ) );
	}

	public function test_format_matches_js(): void {
		self::assertSame( '0.8', Motion::format( 0.8 ) );
		self::assertSame( '2', Motion::format( 2 ) );
		self::assertSame( '0', Motion::format( -0.0001 ) );
		self::assertSame( '1.235', Motion::format( 1.23456 ) );
		self::assertSame( '0', Motion::format( NAN ) );
	}

	public function test_sanitized_value_is_stable(): void {
		foreach ( array(
			array(
				'type'             => 'scroll',
				'scrollScaleValue' => 1.0,
			),
			array(
				'type'    => 'entrance',
				'opacity' => 0.5,
			),
		) as $input ) {
			$once = Motion::sanitize( $input );
			self::assertSame( $once, Motion::sanitize( $once ) );
		}
		self::assertSame(
			array(
				'type'             => 'scroll',
				'scrollScaleValue' => 1,
			),
			Motion::sanitize(
				array(
					'type'             => 'scroll',
					'scrollScaleValue' => 1.0,
				)
			)
		);
	}
}
