<?php
/**
 * Tests für Import/Export der Einstellungen.
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Settings;

use Brain\Monkey\Functions;
use Cf65\Blocks\Icons\CustomIcons;
use Cf65\Blocks\Settings\BlockCss;
use Cf65\Blocks\Settings\GlobalStyles;
use Cf65\Blocks\Settings\RoleManager;
use Cf65\Blocks\Settings\SettingsPage;
use Cf65\Blocks\Settings\SettingsTransfer;
use Cf65\Blocks\Tests\Unit\TestCase;

final class SettingsTransferTest extends TestCase {

	/**
	 * Gespeicherte Optionen.
	 *
	 * @var array<string, mixed>
	 */
	private array $options = array();

	protected function setUp(): void {
		parent::setUp();
		$this->options = array();
		Functions\when( '__' )->returnArg();
		Functions\when( 'esc_attr' )->alias( static fn ( string $text ): string => \htmlspecialchars( $text, ENT_QUOTES, 'UTF-8' ) );
		Functions\when( 'sanitize_text_field' )->alias( static fn ( string $text ): string => \trim( \strip_tags( $text ) ) );
		Functions\when( 'sanitize_title' )->alias( static fn ( string $text ): string => \strtolower( (string) \preg_replace( '/[^A-Za-z0-9]+/', '-', $text ) ) );
		Functions\when( 'home_url' )->justReturn( 'https://example.test' );
		Functions\when( 'get_option' )->alias( fn ( string $name, mixed $fallback = false ): mixed => $this->options[ $name ] ?? $fallback );
		Functions\when( 'update_option' )->alias(
			function ( string $name, mixed $value ): bool {
				$this->options[ $name ] = $value;
				return true;
			}
		);
		$roles = \Mockery::mock();
		$roles->allows( 'get_names' )->andReturn(
			array(
				'editor' => 'Editor',
				'author' => 'Author',
			)
		);
		Functions\when( 'wp_roles' )->justReturn( $roles );
		Functions\when( 'translate_user_role' )->returnArg();
	}

	public function test_areas(): void {
		self::assertSame( SettingsTransfer::AREAS, SettingsTransfer::areas( null ) );
		self::assertSame( SettingsTransfer::AREAS, SettingsTransfer::areas( array() ) );
		self::assertSame( array( 'global', 'roles' ), SettingsTransfer::areas( 'roles, global,unbekannt' ) );
		self::assertSame( array(), SettingsTransfer::areas( array( 'unbekannt' ) ) );
	}

	public function test_check_rejects_foreign_and_newer_files(): void {
		self::assertIsString( SettingsTransfer::check( 'kaputt' ) );
		self::assertIsString( SettingsTransfer::check( array( 'format' => 'anderes' ) ) );
		self::assertIsString(
			SettingsTransfer::check(
				array(
					'format'  => SettingsTransfer::FORMAT,
					'version' => SettingsTransfer::FORMAT_VERSION + 1,
					'areas'   => array(),
				)
			)
		);
		self::assertSame(
			array( 'global', 'roles' ),
			SettingsTransfer::check(
				array(
					'format'  => SettingsTransfer::FORMAT,
					'version' => 1,
					'areas'   => array(
						'roles'  => array(),
						'boese'  => array(),
						'global' => array(),
					),
				)
			)
		);
	}

	public function test_export_and_import_round_trip(): void {
		$this->options = array(
			GlobalStyles::OPTION  => array(
				'colors'     => array(
					array(
						'slug'  => 'brand',
						'name'  => 'Marke',
						'color' => '#112233',
					),
				),
				'typography' => array(),
			),
			RoleManager::OPTION   => array( 'author' => array( 'panels' => array( 'customCss' ) ) ),
			BlockCss::OPTION      => array( 'cf65/heading' => '& { margin: 0 }' ),
			SettingsPage::OPTION  => array( 'autoRecovery' => false ),
			CustomIcons::OPTION   => array(
				'custom-stern' => array(
					'g' => 'custom',
					't' => 'f',
					'l' => 'Stern',
					'v' => '0 0 10 10',
					'e' => array( array( 'path', array( 'd' => 'M1 1L9 9' ) ) ),
				),
			),
		);
		$before = $this->options;

		$file = \json_decode( (string) \json_encode( SettingsTransfer::export( array( 'global', 'icons', 'roles', 'blockCss', 'options' ) ) ), true );
		self::assertSame( SettingsTransfer::FORMAT, $file['format'] );
		self::assertSame( array( 'global', 'icons', 'roles', 'blockCss', 'options' ), \array_keys( $file['areas'] ) );
		self::assertStringStartsWith( '<svg xmlns="http://www.w3.org/2000/svg"', $file['areas']['icons']['custom-stern']['svg'] );

		$this->options = array();
		$report        = SettingsTransfer::import( $file, SettingsTransfer::AREAS, true );

		self::assertSame(
			array(
				'imported' => array( 'global', 'icons', 'roles', 'blockCss', 'options' ),
				'skipped'  => array(),
				'messages' => array(),
			),
			$report
		);
		self::assertSame( GlobalStyles::sanitize( $before[ GlobalStyles::OPTION ] ), $this->options[ GlobalStyles::OPTION ] );
		self::assertSame( $before[ BlockCss::OPTION ], $this->options[ BlockCss::OPTION ] );
		self::assertSame( RoleManager::sanitize( $before[ RoleManager::OPTION ] ), $this->options[ RoleManager::OPTION ] );
		self::assertSame( array( 'custom-stern' ), \array_keys( $this->options[ CustomIcons::OPTION ] ) );
		self::assertSame( $before[ CustomIcons::OPTION ]['custom-stern']['e'], $this->options[ CustomIcons::OPTION ]['custom-stern']['e'] );
		self::assertFalse( $this->options[ SettingsPage::OPTION ]['autoRecovery'] );
	}

	public function test_import_checks_everything_again(): void {
		$file = array(
			'format'  => SettingsTransfer::FORMAT,
			'version' => 1,
			'areas'   => array(
				'roles'    => array(
					'gibtsnicht' => array( 'panels' => array( 'motion' ) ),
					'editor'     => array( 'panels' => array( 'motion', 'boese' ) ),
				),
				'blockCss' => array( 'cf65/heading' => 'a { color: red }' ),
				'icons'    => array(
					'custom-boese' => array(
						'label' => '<b>Böse</b>',
						'svg'   => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><script>alert(1)</script></svg>',
					),
					'kein-name'    => array(
						'label' => 'Gut',
						'svg'   => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9" onload="alert(1)"><path d="M1 1" onclick="x"/></svg>',
					),
				),
				'options'  => array(
					'autoRecovery' => 'ja',
					'boese'        => true,
				),
			),
		);

		$report = SettingsTransfer::import( $file, array( 'roles', 'blockCss', 'icons', 'options' ), false );

		self::assertIsArray( $report );
		self::assertSame( array( 'icons', 'roles', 'options' ), $report['imported'] );
		self::assertSame( array( 'blockCss' ), $report['skipped'] );
		self::assertCount( 2, $report['messages'] );
		self::assertArrayNotHasKey( BlockCss::OPTION, $this->options );
		self::assertSame(
			array(
				'editor' => array(
					'blocks' => array(),
					'panels' => array( 'motion' ),
				),
			),
			$this->options[ RoleManager::OPTION ]
		);
		self::assertSame( array( 'custom-gut' ), \array_keys( $this->options[ CustomIcons::OPTION ] ) );
		self::assertSame( array( array( 'path', array( 'd' => 'M1 1' ) ) ), $this->options[ CustomIcons::OPTION ]['custom-gut']['e'] );
		self::assertSame(
			array(
				'autoRecovery'   => true,
				'coreConditions' => true,
			),
			$this->options[ SettingsPage::OPTION ]
		);
	}

	public function test_import_skips_areas_not_chosen_or_missing(): void {
		$this->options[ BlockCss::OPTION ] = array( 'cf65/text' => 'a { color: red }' );
		$file                              = array(
			'format'  => SettingsTransfer::FORMAT,
			'version' => 1,
			'areas'   => array( 'blockCss' => array() ),
		);

		$report = SettingsTransfer::import( $file, array( 'roles' ), true );

		self::assertIsArray( $report );
		self::assertSame( array(), $report['imported'] );
		self::assertSame( array( 'cf65/text' => 'a { color: red }' ), $this->options[ BlockCss::OPTION ] );
		self::assertIsString( SettingsTransfer::import( array(), SettingsTransfer::AREAS, true ) );
	}
}
