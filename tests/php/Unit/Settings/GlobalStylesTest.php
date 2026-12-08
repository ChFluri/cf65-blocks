<?php
/**
 * Tests für globale Farben, Typografie und Einstellungen.
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Settings;

use Brain\Monkey\Functions;
use Cf65\Blocks\Settings\GlobalStyles;
use Cf65\Blocks\Settings\SettingsPage;
use Cf65\Blocks\Tests\Unit\TestCase;

final class GlobalStylesTest extends TestCase {

	protected function setUp(): void {
		parent::setUp();
		Functions\when( 'sanitize_text_field' )->alias( static fn ( string $text ): string => \trim( \strip_tags( $text ) ) );
	}

	public function test_invalid_input_is_dropped(): void {
		$empty = array(
			'colors'     => array(),
			'typography' => array(),
		);
		self::assertSame( $empty, GlobalStyles::sanitize( 'x' ) );
		self::assertSame(
			$empty,
			GlobalStyles::sanitize(
				array(
					'colors'     => array(
						'x',
						array( 'slug' => 'a}b', 'color' => '#fff' ),
						array( 'slug' => 'a', 'color' => 'red;}</style>' ),
						array( 'slug' => 'loop', 'color' => 'var(--cf65-color-loop)' ),
					),
					'typography' => array(
						'h1'   => array(
							'fontFamily' => 'x;}',
							'fontSize'   => array( 'desktop' => '1px;', 'watch' => '2px' ),
							'fontWeight' => '1000',
							'lineHeight' => '1}',
							'unbekannt'  => 'x',
						),
						'body' => array( 'fontWeight' => '400' ),
					),
				)
			)
		);
	}

	public function test_colors_are_unique_and_named(): void {
		$colors = GlobalStyles::sanitize(
			array(
				'colors' => array(
					array( 'slug' => '123', 'name' => '<b>Eins</b>', 'color' => '#111111' ),
					array( 'slug' => '123', 'color' => '#222222' ),
					array( 'slug' => 'zwei', 'color' => '#333333' ),
				),
			)
		)['colors'];
		self::assertSame( array( '123', 'zwei' ), \array_column( $colors, 'slug' ) );
		self::assertSame( array( 'Eins', 'zwei' ), \array_column( $colors, 'name' ) );
	}

	public function test_css(): void {
		self::assertSame( '', GlobalStyles::css( false ) );
		self::assertSame(
			':root{--cf65-color-primaer:#0a7d2c}'
			. '.cf65-heading:where(h1){font-family:var(--wp--preset--font-family--inter);font-weight:700;color:var(--cf65-color-primaer);font-size:3rem}'
			. '.cf65-text{font-family:Georgia, Cambria, "Times New Roman", serif;line-height:1.6}'
			. '@media (max-width:1024px){.cf65-heading:where(h1){font-size:2.5rem}}'
			. '@media (max-width:767px){.cf65-heading:where(h1){font-size:2rem}.cf65-button__link{font-size:14px}}',
			GlobalStyles::css(
				array(
					'colors'     => array( array( 'slug' => 'primaer', 'name' => 'Primär', 'color' => '#0a7d2c' ) ),
					'typography' => array(
						'button' => array( 'fontSize' => array( 'mobile' => '14px' ) ),
						'h1'     => array(
							'fontFamily' => 'var(--wp--preset--font-family--inter)',
							'fontSize'   => array( 'mobile' => '2rem', 'desktop' => '3rem', 'tablet' => '2.5rem' ),
							'fontWeight' => '700',
							'color'      => 'var(--cf65-color-primaer)',
						),
						'text'   => array( 'fontFamily' => 'system-serif', 'lineHeight' => '1.6' ),
					),
				)
			)
		);
	}

	public function test_options_default_to_true(): void {
		$on = array(
			'autoRecovery'   => true,
			'coreConditions' => true,
		);
		self::assertSame( $on, SettingsPage::sanitize_options( null ) );
		self::assertSame( $on, SettingsPage::sanitize_options( array( 'autoRecovery' => '0' ) ) );
		self::assertFalse( SettingsPage::sanitize_options( array( 'coreConditions' => false ) )['coreConditions'] );
	}
}
