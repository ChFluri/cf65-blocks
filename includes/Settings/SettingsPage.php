<?php
/**
 * Einstellungsseite „Einstellungen → cf65 Blocks“ und ihre REST-Route.
 *
 * Routen `cf65-blocks/v1/settings` (GET, POST), `/settings/export` (GET) und
 * `/settings/import` (POST), nur mit `manage_options`.
 * Alle Werte werden beim Speichern geprüft; unbekannte Schlüssel entfallen.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Settings;

use Cf65\Blocks\Debug\DebugMode;
use Cf65\Blocks\Icons\CustomIcons;
use Cf65\Blocks\Icons\FontAwesome;

/**
 * Seite, Route und allgemeine Optionen.
 */
final class SettingsPage {

	public const OPTION = 'cf65_blocks_options';

	public const CAPABILITY = 'manage_options';

	private const SLUG = 'cf65-blocks';

	/** Allgemeine Schalter mit Standardwert. */
	private const DEFAULTS = array(
		'autoRecovery'   => true,
		'coreConditions' => true,
	);

	/**
	 * Konstruktor.
	 *
	 * @param string $plugin_file Absoluter Pfad der Plugin-Hauptdatei.
	 */
	public function __construct( private readonly string $plugin_file ) {}

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_action( 'admin_menu', array( $this, 'add_page' ) );
		\add_action( 'rest_api_init', array( $this, 'register_routes' ) );
		// Früh: Filter im Code (Standard-Priorität) behalten das letzte Wort.
		\add_filter( 'cf65_blocks/auto_recovery', static fn (): bool => self::options()['autoRecovery'], 1 );
		\add_filter( 'cf65_blocks/conditions/core_blocks', static fn (): bool => self::options()['coreConditions'], 1 );
		\add_filter( 'plugin_action_links_' . \plugin_basename( $this->plugin_file ), array( $this, 'action_link' ) );
	}

	/**
	 * Allgemeine Schalter.
	 *
	 * @return array{autoRecovery: bool, coreConditions: bool}
	 */
	public static function options(): array {
		return self::sanitize_options( \get_option( self::OPTION, array() ) );
	}

	/**
	 * Prüft die Schalter.
	 *
	 * @param mixed $value Rohwert.
	 * @return array{autoRecovery: bool, coreConditions: bool}
	 */
	public static function sanitize_options( mixed $value ): array {
		$options = self::DEFAULTS;
		foreach ( \array_keys( $options ) as $key ) {
			if ( \is_array( $value ) && \is_bool( $value[ $key ] ?? null ) ) {
				$options[ $key ] = $value[ $key ];
			}
		}
		return $options;
	}

	/**
	 * Menüeintrag.
	 */
	public function add_page(): void {
		$hook = \add_options_page(
			\__( 'cf65 Blocks', 'cf65-blocks' ),
			\__( 'cf65 Blocks', 'cf65-blocks' ),
			self::CAPABILITY,
			self::SLUG,
			static function (): void {
				echo '<div class="wrap"><h1>' . \esc_html__( 'cf65 Blocks', 'cf65-blocks' ) . '</h1><div id="cf65-blocks-settings"></div></div>';
			}
		);
		if ( \is_string( $hook ) ) {
			\add_action(
				'load-' . $hook,
				function (): void {
					\add_action( 'admin_enqueue_scripts', array( $this, 'enqueue' ) );
				}
			);
		}
	}

	/**
	 * Link in der Plugin-Liste.
	 *
	 * @param array<mixed> $links Links.
	 * @return array<mixed>
	 */
	public function action_link( array $links ): array {
		if ( \current_user_can( self::CAPABILITY ) ) {
			\array_unshift( $links, '<a href="' . \esc_url( \admin_url( 'options-general.php?page=' . self::SLUG ) ) . '">' . \esc_html__( 'Einstellungen', 'cf65-blocks' ) . '</a>' );
		}
		return $links;
	}

	/**
	 * Skript und Stile der Seite.
	 */
	public function enqueue(): void {
		$dir = \dirname( $this->plugin_file ) . '/build/settings/';
		if ( ! \is_readable( $dir . 'index.asset.php' ) ) {
			return;
		}
		/** @var array{dependencies: list<non-empty-string>, version: string} $asset */
		$asset = require $dir . 'index.asset.php';
		\wp_enqueue_script( 'cf65-blocks-settings', \plugins_url( 'build/settings/index.js', $this->plugin_file ), $asset['dependencies'], $asset['version'], array( 'in_footer' => true ) );
		// Wie im Editor: Die Umwandlung kennt die Vorgaben einzelner Themes.
		\wp_add_inline_script(
			'cf65-blocks-settings',
			'window.cf65BlocksConfig = ' . \wp_json_encode( array( 'theme' => \get_template() ), JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES ) . ';',
			'before'
		);
		\wp_set_script_translations( 'cf65-blocks-settings', 'cf65-blocks', \dirname( $this->plugin_file ) . '/languages' );
		\wp_enqueue_style( 'cf65-blocks-settings', \plugins_url( 'build/settings/index.css', $this->plugin_file ), array( 'wp-components' ), $asset['version'] );
	}

	/**
	 * REST-Route.
	 */
	public function register_routes(): void {
		$permission = static fn (): bool => \current_user_can( self::CAPABILITY );
		\register_rest_route(
			'cf65-blocks/v1',
			'/settings',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => fn (): \WP_REST_Response => new \WP_REST_Response( $this->data() ),
					'permission_callback' => $permission,
				),
				array(
					'methods'             => 'POST',
					'callback'            => array( $this, 'save' ),
					'permission_callback' => $permission,
					'args'                => array(
						'global'   => array( 'type' => 'object' ),
						'options'  => array( 'type' => 'object' ),
						'debug'    => array( 'type' => 'boolean' ),
						'roles'    => array( 'type' => 'object' ),
						'blockCss' => array( 'type' => 'object' ),
					),
				),
			)
		);
		\register_rest_route(
			'cf65-blocks/v1',
			'/settings/export',
			array(
				'methods'             => 'GET',
				'callback'            => static fn ( \WP_REST_Request $request ): \WP_REST_Response => new \WP_REST_Response( SettingsTransfer::export( SettingsTransfer::areas( $request->get_param( 'areas' ) ) ) ),
				'permission_callback' => $permission,
				'args'                => array(
					'areas' => array(
						'type'  => 'array',
						'items' => array(
							'type' => 'string',
							'enum' => SettingsTransfer::AREAS,
						),
					),
				),
			)
		);
		\register_rest_route(
			'cf65-blocks/v1',
			'/settings/import',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'import' ),
				'permission_callback' => $permission,
				'args'                => array(
					'file'  => array(
						'type'     => 'object',
						'required' => true,
					),
					'areas' => array(
						'type'     => 'array',
						'required' => true,
						'items'    => array(
							'type' => 'string',
							'enum' => SettingsTransfer::AREAS,
						),
					),
				),
			)
		);
	}

	/**
	 * Importiert eine Datei aus dem Export.
	 *
	 * @param \WP_REST_Request $request Anfrage.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	public function import( \WP_REST_Request $request ): \WP_REST_Response|\WP_Error {
		$areas = $request->get_param( 'areas' );
		$areas = \is_array( $areas ) ? SettingsTransfer::areas( $areas ) : array();
		if ( array() === $areas ) {
			return new \WP_Error( 'cf65_no_areas', \__( 'Bitte mindestens einen Bereich wählen.', 'cf65-blocks' ), array( 'status' => 400 ) );
		}
		$report = SettingsTransfer::import( $request->get_param( 'file' ), $areas, \current_user_can( BlockCss::CAPABILITY ) );
		if ( \is_string( $report ) ) {
			return new \WP_Error( 'cf65_invalid_file', $report, array( 'status' => 400 ) );
		}
		return new \WP_REST_Response(
			array(
				'report'   => $report,
				'settings' => $this->data(),
			)
		);
	}

	/**
	 * Speichert die übergebenen Bereiche.
	 *
	 * @param \WP_REST_Request $request Anfrage.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	public function save( \WP_REST_Request $request ): \WP_REST_Response {
		if ( $request->has_param( 'global' ) ) {
			\update_option( GlobalStyles::OPTION, GlobalStyles::sanitize( $request->get_param( 'global' ) ) );
		}
		if ( $request->has_param( 'options' ) ) {
			\update_option( self::OPTION, self::sanitize_options( $request->get_param( 'options' ) ) );
		}
		if ( $request->has_param( 'roles' ) ) {
			\update_option( RoleManager::OPTION, RoleManager::sanitize( $request->get_param( 'roles' ), \array_column( RoleManager::roles(), 'slug' ) ) );
		}
		// Ohne `unfiltered_html` bleibt das gespeicherte CSS unverändert.
		if ( $request->has_param( 'blockCss' ) && \current_user_can( BlockCss::CAPABILITY ) ) {
			\update_option( BlockCss::OPTION, BlockCss::sanitize( $request->get_param( 'blockCss' ) ) );
		}
		if ( $request->has_param( 'debug' ) ) {
			\update_option( DebugMode::OPTION, true === $request->get_param( 'debug' ) ? '1' : '0' );
		}
		return new \WP_REST_Response( $this->data() );
	}

	/**
	 * Daten der Seite.
	 *
	 * @return array<string, mixed>
	 */
	private function data(): array {
		$global = GlobalStyles::get();
		return array(
			'global'      => array(
				'colors'     => $global['colors'],
				// Leeres Array wäre in JSON eine Liste.
				'typography' => (object) $global['typography'],
			),
			'options'     => self::options(),
			'debug'       => (bool) \get_option( DebugMode::OPTION, false ),
			'debugForced' => \defined( 'CF65_BLOCKS_DEBUG' ) && true === \constant( 'CF65_BLOCKS_DEBUG' ),
			'fonts'       => GlobalStyles::fonts(),
			'icons'       => (object) CustomIcons::all(),
			'fontAwesome' => FontAwesome::status(),
			'roles'       => (object) RoleManager::get(),
			'roleList'    => RoleManager::roles(),
			'blockList'   => RoleManager::blocks(),
			'blockCss'    => (object) BlockCss::get(),
			'cssBlocks'   => BlockCss::blocks(),
			'canCss'      => \current_user_can( BlockCss::CAPABILITY ),
			'areas'       => SettingsTransfer::AREAS,
		);
	}
}
