<?php
/**
 * Eigene Icons (UMSETZPLAN E19): hochgeladen unter „Einstellungen → cf65
 * Blocks → Icons“, gespeichert im Format von icons.json.
 *
 * Namen beginnen mit `custom-`, damit sie nie mit mitgelieferten Icons
 * zusammenfallen und Blöcke auch nach dem Löschen gültig bleiben
 * (src/icons/library.js, slotProps).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Icons;

/**
 * Speichert eigene Icons; REST-Route nur für Administratoren.
 */
final class CustomIcons {

	public const OPTION = 'cf65_blocks_icons';

	public const PREFIX = 'custom-';

	public const CAPABILITY = 'manage_options';

	private const MAX_ICONS = 200;

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_action( 'rest_api_init', array( $this, 'register_routes' ) );
		\add_action( 'enqueue_block_editor_assets', array( $this, 'editor_data' ), 20 );
	}

	/**
	 * Alle eigenen Icons nach Name.
	 *
	 * @return array<string, array<string, mixed>>
	 */
	public static function all(): array {
		$icons = array();
		$raw   = \get_option( self::OPTION, array() );
		foreach ( \is_array( $raw ) ? $raw : array() as $name => $icon ) {
			if ( self::is_name( $name ) && \is_array( $icon ) && \is_array( $icon['e'] ?? null ) ) {
				/** @var array<string, mixed> $icon */
				$icons[ (string) $name ] = $icon;
			}
		}
		return $icons;
	}

	/**
	 * Ob ein Name zu einem eigenen Icon gehören kann.
	 *
	 * @param mixed $name Name.
	 */
	public static function is_name( mixed $name ): bool {
		return \is_string( $name ) && \str_starts_with( $name, self::PREFIX ) && 1 === \preg_match( IconLibrary::NAME_PATTERN, $name );
	}

	/**
	 * Freier Name zu einer Beschriftung.
	 *
	 * @param string   $label Beschriftung.
	 * @param string[] $taken Vergebene Namen.
	 */
	public static function unique_name( string $label, array $taken ): string {
		$slug = (string) \preg_replace( '/[^a-z0-9-]+/', '', \sanitize_title( $label ) );
		$slug = \trim( \substr( $slug, 0, 48 ), '-' );
		$base = self::PREFIX . ( '' === $slug ? 'icon' : $slug );
		$name = $base;
		$i    = 2;
		while ( \in_array( $name, $taken, true ) ) {
			$name = $base . '-' . $i;
			++$i;
		}
		return $name;
	}

	/**
	 * Icons für den Editor.
	 */
	public function editor_data(): void {
		\wp_add_inline_script(
			'cf65-blocks-editor',
			'window.cf65BlocksIcons = ' . \wp_json_encode( (object) self::all(), JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES ) . ';',
			'before'
		);
	}

	/**
	 * REST-Routen (nur Schreiben; gelesen wird über Editor und Einstellungsseite).
	 */
	public function register_routes(): void {
		$permission = static fn (): bool => \current_user_can( self::CAPABILITY );
		\register_rest_route(
			'cf65-blocks/v1',
			'/icons',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'create' ),
				'permission_callback' => $permission,
				'args'                => array(
					'label' => array(
						'type'              => 'string',
						'required'          => true,
						'maxLength'         => 200,
						'sanitize_callback' => 'sanitize_text_field',
						'validate_callback' => 'rest_validate_request_arg',
					),
					'svg'   => array(
						'type'     => 'string',
						'required' => true,
					),
				),
			)
		);
		\register_rest_route(
			'cf65-blocks/v1',
			'/icons/(?P<name>custom-[a-z0-9-]{1,57})',
			array(
				'methods'             => 'DELETE',
				'callback'            => array( $this, 'delete' ),
				'permission_callback' => $permission,
			)
		);
	}

	/**
	 * Neues Icon.
	 *
	 * @param \WP_REST_Request $request Anfrage.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	public function create( \WP_REST_Request $request ): \WP_REST_Response|\WP_Error {
		$icons = self::all();
		if ( \count( $icons ) >= self::MAX_ICONS ) {
			return new \WP_Error( 'cf65_too_many', \__( 'Es gibt bereits zu viele eigene Icons.', 'cf65-blocks' ), array( 'status' => 400 ) );
		}
		$svg    = $request->get_param( 'svg' );
		$parsed = SvgImporter::parse( \is_string( $svg ) ? $svg : '' );
		if ( \is_string( $parsed ) ) {
			return new \WP_Error( 'cf65_invalid_svg', $parsed, array( 'status' => 400 ) );
		}
		$label = \mb_substr( \trim( (string) $request->get_param( 'label' ) ), 0, 60 );
		$name  = self::unique_name( $label, \array_keys( $icons ) );

		$icons[ $name ] = array(
			'g' => 'custom',
			't' => 'f',
			'l' => '' === $label ? $name : $label,
			'v' => $parsed['v'],
			'e' => $parsed['e'],
		);
		self::save( $icons );
		return new \WP_REST_Response(
			array(
				'name'       => $name,
				'icon'       => $icons[ $name ],
				'multicolor' => $parsed['colors'] > 1,
			),
			201
		);
	}

	/**
	 * Icon löschen. Blöcke behalten den (wirkungslosen) Namen.
	 *
	 * @param \WP_REST_Request $request Anfrage.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	public function delete( \WP_REST_Request $request ): \WP_REST_Response|\WP_Error {
		$icons = self::all();
		$name  = $request->get_param( 'name' );
		if ( ! \is_string( $name ) || ! isset( $icons[ $name ] ) ) {
			return new \WP_Error( 'cf65_not_found', \__( 'Dieses Icon gibt es nicht mehr.', 'cf65-blocks' ), array( 'status' => 404 ) );
		}
		unset( $icons[ $name ] );
		self::save( $icons );
		return new \WP_REST_Response( array( 'deleted' => true ) );
	}

	/**
	 * Speichert alle Icons. Nicht automatisch geladen: gebraucht wird die
	 * Option nur auf Seiten mit eigenen Icons.
	 *
	 * @param array<string, array<string, mixed>> $icons Icons.
	 */
	private static function save( array $icons ): void {
		\update_option( self::OPTION, $icons, false );
	}
}
