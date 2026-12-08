<?php
/**
 * Tests für eigenes CSS (Ausgabe, Rechte beim Speichern).
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Advanced;

use Cf65\Blocks\Advanced\CustomCss;
use Cf65\Blocks\Security\AttributeGuard;
use Cf65\Blocks\Security\CapabilityGuard;
use Cf65\Blocks\Styles\CssGenerator;
use Cf65\Blocks\Styles\StyleRenderer;
use Cf65\Blocks\Tests\Unit\Security\BlockTypes;
use Cf65\Blocks\Tests\Unit\TestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class CustomCssTest extends TestCase {

	/**
	 * @return iterable<string, array{mixed, string}>
	 */
	public static function cases(): iterable {
		$json = (string) \file_get_contents( \dirname( __DIR__, 3 ) . '/fixtures/advanced/custom-css.json' );
		foreach ( \json_decode( $json, true, 512, JSON_THROW_ON_ERROR )['cases'] as $case ) {
			yield $case['name'] => array( $case['input'], $case['css'] );
		}
	}

	#[DataProvider( 'cases' )]
	public function test_scope( mixed $input, string $expected ): void {
		self::assertSame( $expected, CustomCss::scope( 'abcd1234', $input ) );
	}

	public function test_needs_valid_id_and_length(): void {
		self::assertSame( '', CustomCss::scope( 'x}y', 'a{top:0}' ) );
		self::assertSame( '', CustomCss::scope( null, 'a{top:0}' ) );
		self::assertNull( CustomCss::sanitize( \str_repeat( 'ö', 10001 ) ) );
		self::assertNull( CustomCss::sanitize( "a\xff" ) );
		self::assertSame( '/* halb', CustomCss::sanitize( '/* halb' ) );
	}

	public function test_output_comes_after_block_settings(): void {
		$map      = array(
			array(
				'attr'     => 'textColor',
				'property' => 'color',
				'type'     => 'color',
			),
		);
		$renderer = new StyleRenderer( new CssGenerator(), static fn (): array => $map );
		$attrs    = array(
			'uniqueId'  => 'abcd1234',
			'textColor' => '#ff0000',
			'customCss' => '&{color:#00ff00}',
		);
		self::assertSame( '.cf65-abcd1234{color:#ff0000}.cf65-abcd1234{color:#00ff00}', $renderer->css_for( 'cf65/text', $attrs ) );

		$without_map = new StyleRenderer( new CssGenerator(), static fn (): ?array => null );
		self::assertSame( '.cf65-abcd1234{color:#00ff00}', $without_map->css_for( 'cf65/text', $attrs ) );
	}

	public function test_every_block_with_id_restricts_the_attribute(): void {
		foreach ( BlockTypes::all() as $name => $type ) {
			if ( isset( $type['attributes']['uniqueId'] ) ) {
				self::assertSame( 'unfiltered_html', $type['supports']['cf65']['capabilities']['customCss'] ?? null, $name );
			}
		}
	}

	/**
	 * @param bool                 $can    Berechtigung.
	 * @param array<string, mixed> $attrs  Neue Attribute.
	 * @param array<string, mixed> $stored Gespeicherte Attribute.
	 * @return mixed
	 */
	private function save( bool $can, array $attrs, array $stored ): mixed {
		$guard = new AttributeGuard( new CapabilityGuard( static fn (): bool => $can ), BlockTypes::resolver() );
		$clean = $guard->sanitize_attributes(
			'cf65/text',
			array( 'uniqueId' => 'abcd1234' ) + $attrs,
			static fn ( string $name, mixed $id ): array => 'cf65/text' === $name && 'abcd1234' === $id ? $stored : array()
		);
		return $clean['customCss'] ?? null;
	}

	public function test_saving_with_capability(): void {
		$old = array( 'customCss' => '& > a{top:0}' );

		self::assertSame( 'b{', $this->save( true, array( 'customCss' => 'b{' ), $old ) );
		self::assertNull( $this->save( true, array(), $old ), 'Löschen erlaubt' );
		self::assertNull( $this->save( true, array( 'customCss' => 5 ), $old ) );
	}

	public function test_saving_without_capability_keeps_stored_value(): void {
		$old = array( 'customCss' => '& > a{top:0}' );

		self::assertSame( '& > a{top:0}', $this->save( false, $old, $old ) );
		self::assertSame( '& > a{top:0}', $this->save( false, array( 'customCss' => '&amp; &gt; a{top:0}' ), $old ), 'kses' );
		self::assertSame( '& > a{top:0}', $this->save( false, array( 'customCss' => 'b{top:0}' ), $old ), 'Änderung verworfen' );
		self::assertSame( '& > a{top:0}', $this->save( false, array(), $old ), 'Löschen verworfen' );
		self::assertNull( $this->save( false, array( 'customCss' => 'b{top:0}' ), array() ), 'Neues verworfen' );
	}
}
