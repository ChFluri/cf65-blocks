<?php
/**
 * Tests für Icon-Verläufe und -Formen (gemeinsame Fälle mit
 * src/advanced/icon-style.js).
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Advanced;

use Brain\Monkey\Functions;
use Cf65\Blocks\Advanced\IconStyle;
use Cf65\Blocks\Advanced\Shapes;
use Cf65\Blocks\Tests\Unit\TestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class IconStyleTest extends TestCase {

	/**
	 * @return array<string, mixed>
	 */
	private static function fixture(): array {
		$json = file_get_contents( dirname( __DIR__, 3 ) . '/fixtures/advanced/icon-style.json' );
		self::assertIsString( $json );
		$data = json_decode( $json, true, 512, JSON_THROW_ON_ERROR );
		self::assertIsArray( $data );
		return $data;
	}

	/**
	 * @return iterable<string, array{array<mixed>, list<string>, string}>
	 */
	public static function shared_cases(): iterable {
		foreach ( self::fixture()['cases'] as $case ) {
			yield $case['name'] => array( $case['attributes'], $case['classes'], $case['style'] );
		}
	}

	/**
	 * @return iterable<string, array{int, list<string>}>
	 */
	public static function line_cases(): iterable {
		foreach ( self::fixture()['lines'] as $case ) {
			yield $case['angle'] . '°' => array( $case['angle'], $case['line'] );
		}
	}

	/**
	 * @return iterable<int, array{mixed, mixed}>
	 */
	public static function gradient_cases(): iterable {
		foreach ( self::fixture()['gradients'] as $case ) {
			yield array( $case['input'], $case['output'] );
		}
	}

	/**
	 * @param array<mixed> $attributes Attribute.
	 * @param list<string> $classes    Erwartete Klassen.
	 * @param string       $style      Erwarteter Stil (mit Platzhaltern).
	 */
	#[DataProvider( 'shared_cases' )]
	public function test_shared_case( array $attributes, array $classes, string $style ): void {
		Functions\stubEscapeFunctions();
		$output = IconStyle::output( $attributes );
		self::assertSame( $classes, $output['classes'] );
		self::assertSame(
			(string) \preg_replace_callback( '/%(blob-\d+)%/', static fn ( array $m ): string => (string) Shapes::blob_url( $m[1] ), $style ),
			$output['style']
		);
	}

	/**
	 * @param list<string> $line Erwartete Punkte.
	 */
	#[DataProvider( 'line_cases' )]
	public function test_line( int $angle, array $line ): void {
		self::assertSame( $line, IconStyle::line( $angle ) );
	}

	#[DataProvider( 'gradient_cases' )]
	public function test_gradient( mixed $input, mixed $output ): void {
		self::assertSame( $output, IconStyle::gradient( $input ) );
	}

	public function test_defs(): void {
		Functions\stubEscapeFunctions();
		self::assertSame(
			'<svg class="cf65-icon-defs" width="0" height="0" aria-hidden="true" focusable="false">'
			. '<linearGradient id="cf65-ig-abc123" gradientUnits="userSpaceOnUse" x1="0%" y1="50%" x2="100%" y2="50%">'
			. '<stop offset="0" style="stop-color:#f00"></stop><stop offset="1" style="stop-color:#00f"></stop>'
			. '</linearGradient></svg>',
			IconStyle::output(
				array(
					'uniqueId'     => 'abc123',
					'iconGradient' => array(
						'from'  => '#f00',
						'to'    => '#00f',
						'angle' => 90,
					),
				)
			)['defs']
		);
		self::assertSame( '', IconStyle::output( array() )['defs'] );
	}

	public function test_shape(): void {
		self::assertSame( 'rounded', IconStyle::shape( 'rounded' ) );
		self::assertNull( IconStyle::shape( 'star' ) );
		self::assertNull( IconStyle::shape( 1 ) );
	}
}
