<?php
/**
 * Tests für die Rahmen-Animation (gemeinsame Fälle mit
 * src/advanced/border-animation.js).
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Advanced;

use Brain\Monkey\Functions;
use Cf65\Blocks\Advanced\AdvancedRenderer;
use Cf65\Blocks\Advanced\BorderAnimation;
use Cf65\Blocks\Security\AttributeGuard;
use Cf65\Blocks\Security\CapabilityGuard;
use Cf65\Blocks\Tests\Unit\Security\BlockTypes;
use Cf65\Blocks\Tests\Unit\TestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class BorderAnimationTest extends TestCase {

	/**
	 * @return iterable<string, array{array<mixed>, mixed, mixed}>
	 */
	public static function shared_cases(): iterable {
		$json = file_get_contents( dirname( __DIR__, 3 ) . '/fixtures/advanced/border-animation.json' );
		self::assertIsString( $json );
		$data = json_decode( $json, true, 512, JSON_THROW_ON_ERROR );
		self::assertIsArray( $data );
		foreach ( $data['cases'] as $case ) {
			yield $case['name'] => array( $case['input'], $case['sanitized'], $case['output'] );
		}
	}

	/**
	 * @param array<mixed> $input Attribute.
	 */
	#[DataProvider( 'shared_cases' )]
	public function test_shared_case( array $input, mixed $sanitized, mixed $output ): void {
		self::assertSame( $sanitized, BorderAnimation::sanitize( $input['cf65BorderAnimation'] ?? null ) );
		self::assertSame( $output, BorderAnimation::output( $input ) );
	}

	public function test_decoration_appends_markup_without_script(): void {
		Functions\stubEscapeFunctions();
		$decoration = AdvancedRenderer::decoration(
			'cf65/card',
			array(
				'cf65BorderAnimation' => array(
					'type'  => 'light',
					'color' => '#0ff',
				),
			)
		);
		self::assertNotNull( $decoration );
		self::assertSame( array( 'cf65-has-border-anim' ), $decoration['classes'] );
		self::assertSame(
			'<span class="cf65-border-anim is-type-light" aria-hidden="true" style="--cf65-ba-c1:#0ff"></span>',
			$decoration['append']
		);
		self::assertFalse( $decoration['script'] );
	}

	public function test_box_blocks_have_the_panel_and_the_guard_cleans_it(): void {
		$types = BlockTypes::all();
		foreach ( array( 'accordion', 'call-to-action', 'card', 'carousel-slide', 'column', 'columns', 'feature', 'feature-grid', 'hero', 'icon-box', 'image-box', 'notification', 'number-box', 'pricing-box', 'team-member', 'testimonial' ) as $block ) {
			self::assertArrayHasKey( 'cf65BorderAnimation', $types[ 'cf65/' . $block ]['attributes'], $block );
		}
		self::assertArrayNotHasKey( 'cf65BorderAnimation', $types['cf65/text']['attributes'] );

		$guard = new AttributeGuard( new CapabilityGuard( static fn (): bool => true ), BlockTypes::resolver() );
		self::assertSame(
			array( 'cf65BorderAnimation' => array( 'type' => 'light' ) ),
			$guard->sanitize_attributes(
				'cf65/card',
				array(
					'cf65BorderAnimation' => array(
						'type'  => 'light',
						'color' => '"><script>',
					),
				)
			)
		);
		self::assertSame( array(), $guard->sanitize_attributes( 'cf65/card', array( 'cf65BorderAnimation' => array( 'type' => 'x' ) ) ) );
	}
}
