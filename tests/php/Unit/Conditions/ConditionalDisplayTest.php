<?php
/**
 * Tests für Hooks von Conditional Display.
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Conditions;

use Brain\Monkey\Filters;
use Brain\Monkey\Functions;
use Cf65\Blocks\Conditions\ConditionalDisplay;
use Cf65\Blocks\Conditions\ConditionRegistry;
use Cf65\Blocks\Conditions\Evaluator;
use Cf65\Blocks\Debug\Profiler;
use Cf65\Blocks\Debug\Profiling;
use Cf65\Blocks\Dynamic\DynamicRegistry;
use Cf65\Blocks\Dynamic\Resolver;
use Cf65\Blocks\Tests\Unit\TestCase;

final class ConditionalDisplayTest extends TestCase {

	private const LOGGED_IN = array(
		'rules' => array(
			array(
				'type'  => 'login',
				'state' => 'in',
			),
		),
	);

	protected function setUp(): void {
		parent::setUp();
		Functions\when( 'is_user_logged_in' )->justReturn( false );
		Functions\when( 'get_the_ID' )->justReturn( false );
	}

	protected function tearDown(): void {
		Profiling::set( null );
		parent::tearDown();
	}

	private static function display(): ConditionalDisplay {
		$registry = new ConditionRegistry();
		return new ConditionalDisplay(
			new Evaluator( new Resolver( new DynamicRegistry( array(), array() ) ), $registry ),
			$registry
		);
	}

	/**
	 * @param string               $name  Blockname.
	 * @param array<string, mixed> $attrs Attribute.
	 * @return array<string, mixed>
	 */
	private static function block( string $name, array $attrs ): array {
		return array(
			'blockName'   => $name,
			'attrs'       => $attrs,
			'innerBlocks' => array(),
		);
	}

	public function test_hidden_block_renders_nothing(): void {
		$block = self::block( 'cf65/text', array( 'cf65Conditions' => self::LOGGED_IN ) );

		self::assertSame( '', self::display()->pre_render( null, $block ) );
	}

	public function test_visible_block_renders_normally(): void {
		Functions\when( 'is_user_logged_in' )->justReturn( true );
		$block = self::block( 'core/paragraph', array( 'cf65Conditions' => self::LOGGED_IN ) );

		self::assertNull( self::display()->pre_render( null, $block ) );
	}

	public function test_blocks_without_conditions_and_short_circuits_are_untouched(): void {
		Functions\expect( 'is_user_logged_in' )->never();

		self::assertNull( self::display()->pre_render( null, self::block( 'cf65/text', array() ) ) );
		self::assertSame( 'cache', self::display()->pre_render( 'cache', self::block( 'cf65/text', array( 'cf65Conditions' => self::LOGGED_IN ) ) ) );
	}

	public function test_core_blocks_can_be_excluded(): void {
		Filters\expectApplied( 'cf65_blocks/conditions/core_blocks' )->andReturn( false );

		self::assertNull( self::display()->pre_render( null, self::block( 'core/paragraph', array( 'cf65Conditions' => self::LOGGED_IN ) ) ) );
		self::assertSame( '', self::display()->pre_render( null, self::block( 'cf65/text', array( 'cf65Conditions' => self::LOGGED_IN ) ) ) );
	}

	public function test_loop_context_comes_from_parent_block(): void {
		$parent          = \Mockery::mock( \WP_Block::class );
		$parent->context = array(
			'postId'   => 42,
			'postType' => 'post',
		);
		$block           = self::block(
			'cf65/text',
			array(
				'cf65Conditions' => array(
					'rules' => array(
						array(
							'type' => 'postId',
							'ids'  => array( 42 ),
						),
					),
				),
			)
		);

		self::assertNull( self::display()->pre_render( null, $block, $parent ) );
		self::assertSame( '', self::display()->pre_render( null, $block ), 'ohne Kontext und ohne aktuellen Beitrag' );
	}

	public function test_add_attribute(): void {
		$display = self::display();
		$args    = $display->add_attribute( array( 'attributes' => array( 'level' => array( 'type' => 'number' ) ) ), 'core/heading' );

		self::assertSame( array( 'type' => 'object' ), $args['attributes']['cf65Conditions'] );
		self::assertSame( array( 'type' => 'number' ), $args['attributes']['level'] );
		self::assertSame( array( 'cf65Conditions' => array( 'type' => 'object' ) ), $display->add_attribute( array(), 'cf65/text' )['attributes'] );

		Filters\expectApplied( 'cf65_blocks/conditions/core_blocks' )->andReturn( false );
		self::assertSame( array(), $display->add_attribute( array(), 'core/paragraph' ) );
	}

	public function test_debug_counts_checks_and_hidden_blocks(): void {
		Functions\when( 'get_num_queries' )->justReturn( 0 );
		$profiler = new Profiler();
		Profiling::set( $profiler );
		$display = self::display();

		$display->pre_render( null, self::block( 'cf65/text', array( 'cf65Conditions' => self::LOGGED_IN ) ) );
		$display->pre_render( null, self::block( 'cf65/text', array( 'cf65Conditions' => array( 'mode' => 'hide' ) + self::LOGGED_IN ) ) );

		$metrics = $profiler->report()['metrics'];
		self::assertSame( 2, $metrics['conditions']['count'] );
		self::assertSame( 1, $metrics['conditions_hidden']['count'] );
	}
}
