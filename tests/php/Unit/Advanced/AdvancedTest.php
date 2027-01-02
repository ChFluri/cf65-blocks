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
use Cf65\Blocks\Advanced\Shapes;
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
		self::assertSame( array( 'motion', 'margin', 'width', 'transform', 'position', 'hover', 'visibility', 'customCss', 'blockStyle' ), $metadata['supports']['cf65']['panels'] );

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

	public function test_absolute_position_marks_the_block(): void {
		$absolute = AdvancedRenderer::decoration( 'cf65/text', array( 'stylePosition' => array( 'mobile' => 'absolute' ) ) );
		self::assertSame( array( 'cf65-is-absolute' ), $absolute['classes'] ?? null );
		self::assertNull( AdvancedRenderer::decoration( 'cf65/text', array( 'stylePosition' => array( 'desktop' => 'sticky' ) ) ) );
		self::assertNull( AdvancedRenderer::decoration( 'cf65/text', array( 'stylePosition' => 'x' ) ) );
	}

	public function test_hover_classes(): void {
		self::assertNull( AdvancedRenderer::decoration( 'cf65/text', array( 'styleHoverParent' => 'ja' ) ) );
		self::assertSame(
			array( 'cf65-opacity-hover', 'cf65-hover-box' ),
			AdvancedRenderer::decoration(
				'cf65/text',
				array(
					'styleOpacityHover' => '0.5',
					'styleHoverParent'  => true,
				)
			)['classes'] ?? null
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

	public function test_section_blocks_get_dividers_and_image_blocks_blob(): void {
		$types = BlockTypes::all();
		foreach ( array( 'hero', 'columns', 'column', 'card', 'call-to-action', 'feature', 'carousel-slide' ) as $block ) {
			self::assertContains( 'dividers', $types[ 'cf65/' . $block ]['supports']['cf65']['panels'], $block );
			self::assertArrayHasKey( 'cf65Dividers', $types[ 'cf65/' . $block ]['attributes'], $block );
		}
		foreach ( array( 'image', 'image-box', 'team-member' ) as $block ) {
			self::assertContains( 'blob', $types[ 'cf65/' . $block ]['supports']['cf65']['panels'], $block );
			self::assertArrayHasKey( 'styleBlob', $types[ 'cf65/' . $block ]['attributes'], $block );
		}
		self::assertNotContains( 'dividers', $types['cf65/text']['supports']['cf65']['panels'] ?? array() );
	}

	public function test_decoration(): void {
		Functions\stubEscapeFunctions();

		self::assertNull( AdvancedRenderer::decoration( 'cf65/text', array() ) );
		self::assertNull( AdvancedRenderer::decoration( 'cf65/text', array( 'styleBlob' => 'nope' ) ) );

		$blob = AdvancedRenderer::decoration( 'cf65/image', array( 'styleBlob' => 'blob-02' ) );
		self::assertNotNull( $blob );
		self::assertSame( array( 'cf65-blob' ), $blob['classes'] );
		self::assertSame( '--cf65-blob:' . Shapes::blob_url( 'blob-02' ), $blob['style'] );
		self::assertFalse( $blob['script'] );

		$section = AdvancedRenderer::decoration(
			'cf65/hero',
			array(
				'cf65Dividers' => array( 'top' => array( array( 'shape' => 'wave' ) ) ),
				'cf65Motion'   => array(
					'type'   => 'entrance',
					'preset' => 'fade',
				),
			)
		);
		self::assertNotNull( $section );
		self::assertSame( array( 'cf65-motion-in', 'cf65-has-dividers' ), $section['classes'] );
		self::assertStringStartsWith( '<div class="cf65-dividers cf65-dividers--top"', $section['append'] );
		self::assertSame( '', $section['prepend'] );
		self::assertTrue( $section['script'] );

		$icon = AdvancedRenderer::decoration(
			'cf65/icon',
			array(
				'uniqueId'     => 'abc123',
				'shapeType'    => 'circle',
				'iconGradient' => array(
					'from' => '#fff',
					'to'   => '#000',
				),
			)
		);
		self::assertNotNull( $icon );
		self::assertSame( array( 'has-icon-gradient', 'cf65-icon--shape-circle' ), $icon['classes'] );
		self::assertSame( '--cf65-icon-paint:url(#cf65-ig-abc123)', $icon['style'] );
		self::assertStringStartsWith( '<svg class="cf65-icon-defs"', $icon['prepend'] );

		self::assertNull(
			AdvancedRenderer::decoration( 'cf65/text', array( 'shapeType' => 'circle' ) ),
			'Icon-Formen nur für cf65/icon'
		);
	}

	public function test_insert_before_close_tag(): void {
		self::assertSame( '<div><p>a</p>X</div>', AdvancedRenderer::insert_before_close_tag( '<div><p>a</p></div>', 'X' ) );
		self::assertSame( 'text', AdvancedRenderer::insert_before_close_tag( 'text', 'X' ) );
	}

	public function test_guard_sanitizes_dividers_blob_and_icon(): void {
		$guard = new AttributeGuard( new CapabilityGuard( static fn (): bool => true ), BlockTypes::resolver() );

		self::assertSame(
			array( 'cf65Dividers' => array( 'bottom' => array( array( 'shape' => 'wave' ) ) ) ),
			$guard->sanitize_attributes(
				'cf65/hero',
				array(
					'cf65Dividers' => array(
						'bottom' => array(
							array(
								'shape' => 'wave',
								'color' => '"><script>',
							),
						),
						'left'   => array( array() ),
					),
				)
			)
		);
		self::assertSame( array(), $guard->sanitize_attributes( 'cf65/image', array( 'styleBlob' => '../../x' ) ) );
		self::assertSame(
			array(
				'shapeType'    => 'blob',
				'shapeBlob'    => 'blob-04',
				'iconGradient' => array(
					'from'  => '#fff',
					'to'    => '#000',
					'angle' => 45,
				),
			),
			$guard->sanitize_attributes(
				'cf65/icon',
				array(
					'shapeType'     => 'blob',
					'shapeBlob'     => 'blob-04',
					'iconGradient'  => array(
						'from'  => '#fff',
						'to'    => '#000',
						'angle' => 45.2,
					),
					'shapeGradient' => array( 'from' => '#fff' ),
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
