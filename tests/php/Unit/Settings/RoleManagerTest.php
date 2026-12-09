<?php
/**
 * Tests für den Role Manager.
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Settings;

use Brain\Monkey\Functions;
use Cf65\Blocks\Settings\RoleManager;
use Cf65\Blocks\Tests\Unit\TestCase;

final class RoleManagerTest extends TestCase {

	protected function setUp(): void {
		parent::setUp();
		RoleManager::flush();
	}

	public function test_sanitize_keeps_only_valid_entries(): void {
		$value = array(
			'editor'      => array(
				'blocks' => array( 'cf65/map', 'cf65/map', 'core/paragraph', 'cf65/<x>', 7, 'cf65/hero' ),
				'panels' => array( 'customCss', 'unbekannt', 'conditions' ),
			),
			'author'      => array(
				'blocks' => array(),
				'panels' => array(),
			),
			'geloescht'   => array( 'panels' => array( 'motion' ) ),
			'Boese Rolle' => array( 'panels' => array( 'motion' ) ),
			'contributor' => 'kaputt',
		);

		self::assertSame(
			array(
				'editor' => array(
					'blocks' => array( 'cf65/hero', 'cf65/map' ),
					'panels' => array( 'conditions', 'customCss' ),
				),
			),
			RoleManager::sanitize( $value, array( 'editor', 'author', 'contributor' ) )
		);
		self::assertArrayHasKey( 'geloescht', RoleManager::sanitize( $value ) );
		self::assertSame( array(), RoleManager::sanitize( 'kaputt' ) );
	}

	public function test_hidden_is_what_all_roles_hide(): void {
		$config = array(
			'editor' => array(
				'blocks' => array( 'cf65/hero', 'cf65/map' ),
				'panels' => array( 'customCss', 'motion' ),
			),
			'author' => array(
				'blocks' => array( 'cf65/map' ),
				'panels' => array( 'customCss' ),
			),
		);

		self::assertSame( $config['editor'], RoleManager::hidden( $config, array( 'editor' ) ) );
		self::assertSame(
			array(
				'blocks' => array( 'cf65/map' ),
				'panels' => array( 'customCss' ),
			),
			RoleManager::hidden( $config, array( 'editor', 'author' ) )
		);
		// Eine Rolle ohne Sperren erlaubt alles.
		self::assertSame(
			array(
				'blocks' => array(),
				'panels' => array(),
			),
			RoleManager::hidden( $config, array( 'editor', 'administrator' ) )
		);
		self::assertSame(
			array(
				'blocks' => array(),
				'panels' => array(),
			),
			RoleManager::hidden( $config, array() )
		);
	}

	public function test_hidden_block_leaves_the_inserter(): void {
		self::user( array( 'editor' ) );
		Functions\when( 'get_option' )->justReturn(
			array(
				'editor' => array(
					'blocks' => array( 'cf65/map' ),
					'panels' => array(),
				),
			)
		);
		$manager = new RoleManager();

		self::assertSame(
			array(
				'title'    => 'Karte',
				'supports' => array(
					'html'     => false,
					'inserter' => false,
				),
			),
			$manager->block_args(
				array(
					'title'    => 'Karte',
					'supports' => array( 'html' => false ),
				),
				'cf65/map'
			)
		);
		self::assertSame( array( 'title' => 'Held' ), $manager->block_args( array( 'title' => 'Held' ), 'cf65/hero' ) );
		self::assertSame( array(), $manager->block_args( array(), 'core/paragraph' ) );
	}

	/**
	 * Angemeldete Person mit diesen Rollen.
	 *
	 * @param list<string> $roles Rollen.
	 */
	private static function user( array $roles ): void {
		Functions\when( 'wp_get_current_user' )->alias(
			static function () use ( $roles ): \WP_User {
				$user        = \Mockery::mock( \WP_User::class );
				$user->ID    = 5;
				$user->roles = $roles;
				$user->shouldReceive( 'exists' )->andReturn( true );
				return $user;
			}
		);
	}
}
