<?php
/**
 * Tests für Sichtbarkeit pro Gerät, Deckkraft und Farbschicht.
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Advanced;

use Cf65\Blocks\Advanced\AdvancedRenderer;
use Cf65\Blocks\Advanced\Visibility;
use Cf65\Blocks\Security\AttributeGuard;
use Cf65\Blocks\Security\CapabilityGuard;
use Cf65\Blocks\Settings\BlockStyles;
use Cf65\Blocks\Styles\CssGenerator;
use Cf65\Blocks\Tests\Unit\Security\BlockTypes;
use Cf65\Blocks\Tests\Unit\TestCase;

final class VisibilityTest extends TestCase {

	public function test_sanitize(): void {
		self::assertNull( Visibility::sanitize( null ) );
		self::assertNull( Visibility::sanitize( 'mobile' ) );
		self::assertNull( Visibility::sanitize( array() ) );
		self::assertNull( Visibility::sanitize( array( 'watch', 1 ) ) );
		self::assertSame( array( 'desktop', 'mobile' ), Visibility::sanitize( array( 'mobile', 'desktop', 'mobile' ) ) );
	}

	public function test_decoration_classes(): void {
		$decoration = AdvancedRenderer::decoration(
			'cf65/columns',
			array(
				'styleOverlayColor' => '#000',
				'cf65Hide'          => array( 'tablet' ),
			)
		);
		self::assertNotNull( $decoration );
		self::assertSame( array( 'cf65-has-overlay', 'cf65-hide-tablet' ), $decoration['classes'] );
		self::assertFalse( $decoration['script'] );
		self::assertNull( AdvancedRenderer::decoration( 'cf65/columns', array( 'styleOverlayColor' => 'x;}' ) ) );
	}

	public function test_css_and_guard(): void {
		$type = BlockTypes::all()['cf65/columns'];
		$raw  = array(
			'minHeight'           => array(
				'desktop' => '100vh',
				'mobile'  => '50vh;}',
			),
			'styleOverlayColor'   => '#102030',
			'styleOverlayOpacity' => '0.6',
			'styleOpacity'        => '0.5',
			'cf65Hide'            => array( 'mobile', 'x' ),
		);

		$guard = new AttributeGuard( new CapabilityGuard( static fn (): bool => true ), BlockTypes::resolver() );
		$clean = $guard->sanitize_attributes( 'cf65/columns', $raw );
		self::assertSame( array( 'desktop' => '100vh' ), $clean['minHeight'] );
		self::assertSame( array( 'mobile' ), $clean['cf65Hide'] );

		self::assertSame(
			'.cf65-abcd1234{min-height:100vh;--cf65-ov-color:#102030;--cf65-ov-opacity:0.6;opacity:0.5}',
			( new CssGenerator() )->generate( 'abcd1234', $type['supports']['cf65']['styles'], $clean )
		);
		$names = BlockStyles::style_attributes( $type['supports']['cf65']['styles'] );
		self::assertNotContains( 'styleOverlayColor', $names, 'gehört wie das Bild nicht zum Stil' );
		self::assertContains( 'styleOpacity', $names );
	}

	public function test_font_weight_only_known_values(): void {
		$guard = new AttributeGuard( new CapabilityGuard( static fn (): bool => true ), BlockTypes::resolver() );
		foreach ( array( 'text', 'heading', 'subtitle', 'button' ) as $block ) {
			self::assertSame( array( 'fontWeight' => '600' ), $guard->sanitize_attributes( 'cf65/' . $block, array( 'fontWeight' => '600' ) ), $block );
			self::assertSame( array(), $guard->sanitize_attributes( 'cf65/' . $block, array( 'fontWeight' => '650;x' ) ), $block );
		}
	}
}
