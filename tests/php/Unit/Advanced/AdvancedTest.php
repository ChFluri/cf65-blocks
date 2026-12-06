<?php
/**
 * Tests für Transform (automatisches Panel, CSS, Klassen) und das Prüfen
 * von `cf65Motion` beim Speichern. Das Setzen der Klassen im HTML
 * (WP_HTML_Tag_Processor) und die Wirkung im Browser prüfen die E2E-Tests.
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Advanced;

use Brain\Monkey\Functions;
use Cf65\Blocks\Advanced\AdvancedRenderer;
use Cf65\Blocks\Security\AttributeGuard;
use Cf65\Blocks\Security\CapabilityGuard;
use Cf65\Blocks\Styles\CssGenerator;
use Cf65\Blocks\Styles\Panels;
use Cf65\Blocks\Tests\Unit\Security\BlockTypes;
use Cf65\Blocks\Tests\Unit\TestCase;

final class AdvancedTest extends TestCase {

	public function test_every_block_with_unique_id_gets_transform_and_motion(): void {
		foreach ( BlockTypes::all() as $name => $type ) {
			$has_id = \array_key_exists( 'uniqueId', $type['attributes'] ?? array() );
			$panels = $type['supports']['cf65']['panels'] ?? array();
			self::assertSame( $has_id, \in_array( 'transform', $panels, true ), $name );
			self::assertSame( $has_id, \in_array( 'motion', $panels, true ), $name );
			if ( $has_id ) {
				self::assertArrayHasKey( 'styleRotate', $type['attributes'], $name );
				self::assertArrayHasKey( 'cf65Motion', $type['attributes'], $name );
			}
		}
	}

	public function test_auto_panels_only_once_and_not_for_blocks_without_id(): void {
		$metadata = Panels::apply(
			array(
				'name'       => 'cf65/test',
				'attributes' => array( 'uniqueId' => array( 'type' => 'string' ) ),
				'supports'   => array( 'cf65' => array( 'panels' => array( 'motion', 'margin' ) ) ),
			)
		);
		self::assertSame( array( 'motion', 'margin', 'transform' ), $metadata['supports']['cf65']['panels'] );

		$plain = array(
			'name'       => 'cf65/plain',
			'attributes' => array( 'text' => array( 'type' => 'string' ) ),
		);
		self::assertSame( $plain, Panels::apply( $plain ) );
	}

	public function test_transform_css_for_text_block(): void {
		$map = BlockTypes::all()['cf65/text']['supports']['cf65']['styles'];
		$css = ( new CssGenerator() )->generate(
			'abcd1234',
			$map,
			array(
				'styleTranslateY'      => array(
					'desktop' => '-10px',
					'mobile'  => '0',
				),
				'styleRotate'          => array( 'desktop' => '5deg' ),
				'styleScale'           => array( 'tablet' => '0.9' ),
				'styleTransformOrigin' => 'top left',
				'styleScaleHover'      => '1.05',
				'styleSkewX'           => array( 'desktop' => '10px' ),
			)
		);

		self::assertSame(
			'.cf65-abcd1234{--cf65-tf-y:-10px;--cf65-tf-rotate:5deg;transform-origin:top left}'
			. '.cf65-abcd1234:hover{--cf65-tf-scale:1.05}'
			. '@media (max-width:1024px){.cf65-abcd1234{--cf65-tf-scale:0.9}}'
			. '@media (max-width:767px){.cf65-abcd1234{--cf65-tf-y:0}}',
			$css
		);
	}

	public function test_transform_state(): void {
		self::assertSame(
			array(
				'normal' => false,
				'hover'  => false,
			),
			AdvancedRenderer::transform_state( array( 'styleTransformOrigin' => 'top left' ) ),
			'Ursprung allein bewirkt nichts'
		);
		self::assertSame(
			array(
				'normal' => true,
				'hover'  => false,
			),
			AdvancedRenderer::transform_state( array( 'styleRotate' => array( 'mobile' => '3deg' ) ) )
		);
		self::assertSame(
			array(
				'normal' => false,
				'hover'  => true,
			),
			AdvancedRenderer::transform_state(
				array(
					'styleScaleHover' => '1.1',
					'styleRotate'     => array( 'desktop' => '3' ),
					'styleSkewX'      => '5deg',
				)
			)
		);
	}

	public function test_guard_sanitizes_transform_and_motion(): void {
		$guard = new AttributeGuard( new CapabilityGuard( static fn (): bool => true ), BlockTypes::resolver() );

		self::assertSame(
			array(
				'styleRotate' => array( 'desktop' => '5deg' ),
				'cf65Motion'  => array(
					'type'   => 'entrance',
					'preset' => 'fade',
				),
			),
			$guard->sanitize_attributes(
				'cf65/text',
				array(
					'styleRotate'     => array(
						'desktop' => '5deg',
						'tablet'  => '5deg;color:red',
					),
					'styleScaleHover' => '1.1)',
					'cf65Motion'      => array(
						'type'   => 'entrance',
						'preset' => 'fade',
						'evil'   => '<script>',
					),
				)
			)
		);
	}

	public function test_guard_removes_invalid_motion_when_saving(): void {
		Functions\when( 'parse_blocks' )->justReturn(
			array(
				array(
					'blockName'   => 'cf65/text',
					'attrs'       => array(
						'uniqueId'   => 't1x2t3x4',
						'cf65Motion' => array( 'type' => 'explode' ),
					),
					'innerBlocks' => array(),
				),
			)
		);
		Functions\expect( 'serialize_blocks' )->once()->andReturnUsing(
			static fn ( array $blocks ): string => (string) \json_encode( $blocks[0]['attrs'] )
		);
		$guard = new AttributeGuard( new CapabilityGuard( static fn (): bool => true ), BlockTypes::resolver() );

		self::assertSame( '{"uniqueId":"t1x2t3x4"}', $guard->sanitize_content( '<!-- wp:cf65/text -->' ) );
	}
}
