<?php
/**
 * Tests für Shape Divider und die Formen-Bibliothek (gemeinsame Fälle mit
 * src/advanced/dividers.js und shapes.js).
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Advanced;

use Brain\Monkey\Functions;
use Cf65\Blocks\Advanced\Dividers;
use Cf65\Blocks\Advanced\Shapes;
use Cf65\Blocks\Blocks\SeparatorRenderer;
use Cf65\Blocks\Tests\Unit\TestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class DividersTest extends TestCase {

	/**
	 * @return iterable<string, array{mixed, mixed, array<string, list<array{shape: string, classes: list<string>, style: string}>>}>
	 */
	public static function shared_cases(): iterable {
		$json = file_get_contents( dirname( __DIR__, 3 ) . '/fixtures/advanced/dividers.json' );
		self::assertIsString( $json );
		$data = json_decode( $json, true, 512, JSON_THROW_ON_ERROR );
		self::assertIsArray( $data );
		foreach ( $data['cases'] as $case ) {
			yield $case['name'] => array( $case['input'], $case['sanitized'], $case['layers'] );
		}
	}

	/**
	 * @param array<string, list<array{shape: string, classes: list<string>, style: string}>> $layers Erwartete Lagen.
	 */
	#[DataProvider( 'shared_cases' )]
	public function test_shared_case( mixed $input, mixed $sanitized, array $layers ): void {
		self::assertSame( $sanitized, Dividers::sanitize( $input ) );

		$shapes   = Shapes::dividers();
		$expected = array();
		foreach ( $layers as $position => $list ) {
			foreach ( $list as $layer ) {
				$expected[ $position ][] = array(
					'path'    => $shapes[ $layer['shape'] ],
					'classes' => $layer['classes'],
					'style'   => $layer['style'],
				);
			}
		}
		self::assertSame( $expected, Dividers::layers( $input ) );
	}

	public function test_markup(): void {
		Functions\stubEscapeFunctions();
		$path = Shapes::dividers()['curve'];

		self::assertSame( '', Dividers::markup( null ) );
		self::assertSame(
			'<div class="cf65-dividers cf65-dividers--bottom" aria-hidden="true">'
			. '<svg class="cf65-dividers__layer is-flip-x" viewBox="0 0 1000 100" preserveAspectRatio="none" focusable="false" style="fill:#000;opacity:0.5">'
			. '<path d="' . $path . '"></path></svg>'
			. '<svg class="cf65-dividers__layer" viewBox="0 0 1000 100" preserveAspectRatio="none" focusable="false">'
			. '<path d="' . $path . '"></path></svg></div>',
			Dividers::markup(
				array(
					'bottom' => array(
						array(
							'shape'   => 'curve',
							'color'   => '#000',
							'opacity' => 0.5,
							'flipX'   => true,
						),
						array( 'shape' => 'curve' ),
					),
				)
			)
		);
	}

	public function test_shape_library(): void {
		self::assertCount( 12, Shapes::dividers() );
		self::assertCount( 12, Shapes::blobs() );
		self::assertSame( 'wave', \array_key_first( Shapes::dividers() ) );
		self::assertSame( Shapes::dividers(), SeparatorRenderer::shapes(), 'Trenner und Divider teilen die Formen' );
		foreach ( Shapes::blobs() as $path ) {
			self::assertMatchesRegularExpression( '/^M[0-9 .,CZ-]+Z$/', $path );
		}
	}

	public function test_blob_url(): void {
		self::assertSame( 'blob-03', Shapes::blob_name( 'blob-03' ) );
		self::assertNull( Shapes::blob_name( 'blob-99' ) );
		self::assertNull( Shapes::blob_name( array( 'blob-01' ) ) );
		self::assertNull( Shapes::blob_url( '$comment' ) );
		self::assertSame(
			"url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Cpath d='" . Shapes::blobs()['blob-01'] . "'/%3E%3C/svg%3E\")",
			Shapes::blob_url( 'blob-01' )
		);
	}
}
