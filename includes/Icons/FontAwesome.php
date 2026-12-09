<?php
/**
 * Font Awesome über die GraphQL-API (UMSETZPLAN E20/E21, Phase 9C).
 *
 * Der API-Token des Font-Awesome-Kontos liegt nur auf dem Server (Option
 * `cf65_blocks_fontawesome`, nicht automatisch geladen) und wird nie an den
 * Browser gegeben. Der Editor sucht über eine eigene REST-Route; gewählte
 * Icons holt der Server als SVG, liest sie mit {@see SvgImporter} ein und
 * speichert sie als eigenes Icon (`custom-fa-…`). Im Frontend gibt es weder
 * ein Skript noch eine Verbindung zu Font Awesome.
 *
 * Pro-Icons gibt es nur, wenn der Token den Scope `svg_icons_pro` hat; sonst
 * liefert die API nur Free-Icons (Scope `svg_icons_free`).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Icons;

/**
 * Verbindung zu Font Awesome.
 */
final class FontAwesome {

	public const OPTION = 'cf65_blocks_fontawesome';

	private const TRANSIENT = 'cf65_blocks_fa_access';

	private const API = 'https://api.fontawesome.com';

	public const VERSION = '7.x';

	/** Suchen und übernehmen: wer Beiträge bearbeitet. */
	public const CAPABILITY = 'edit_posts';

	private const PAGE_SIZE = 30;

	private const ID_PATTERN = '/^[a-z0-9][a-z0-9-]{0,47}$/D';

	private const PREFIX_PATTERN = '/^fa[a-z]{1,6}$/D';

	/** Familien der API (Enum `Family`, klein mit Bindestrich). */
	public const FAMILIES = array(
		'chisel',
		'classic',
		'duotone',
		'etch',
		'graphite',
		'jelly',
		'jelly-duo',
		'jelly-fill',
		'mosaic',
		'notdog',
		'notdog-duo',
		'pixel',
		'sharp',
		'sharp-duotone',
		'slab',
		'slab-duo',
		'slab-press',
		'slab-press-duo',
		'thumbprint',
		'utility',
		'utility-duo',
		'utility-fill',
		'vellum',
		'whiteboard',
	);

	/** Stile der API (Enum `Style`). */
	public const STYLES = array( 'brands', 'duotone', 'light', 'regular', 'semibold', 'solid', 'thin' );

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_action( 'rest_api_init', array( $this, 'register_routes' ) );
	}

	/**
	 * Gespeicherte Verbindung.
	 *
	 * @return array{token: string, scopes: list<string>}
	 */
	public static function settings(): array {
		$raw    = \get_option( self::OPTION, array() );
		$token  = \is_array( $raw ) && \is_string( $raw['token'] ?? null ) ? $raw['token'] : '';
		$scopes = \is_array( $raw ) && \is_array( $raw['scopes'] ?? null ) ? \array_values( \array_filter( $raw['scopes'], 'is_string' ) ) : array();
		return array(
			'token'  => $token,
			'scopes' => $scopes,
		);
	}

	/**
	 * Status für Einstellungsseite und Editor (ohne Token).
	 *
	 * @return array{connected: bool, pro: bool, scopes: list<string>}
	 */
	public static function status(): array {
		$settings = self::settings();
		return array(
			'connected' => '' !== $settings['token'],
			'pro'       => \in_array( 'svg_icons_pro', $settings['scopes'], true ),
			'scopes'    => $settings['scopes'],
		);
	}

	/**
	 * Verbindet mit einem API-Token (prüft ihn bei Font Awesome) oder trennt
	 * mit leerem Token.
	 *
	 * @param string $token API-Token.
	 * @return array{connected: bool, pro: bool, scopes: list<string>}|\WP_Error
	 */
	public static function connect( string $token ): array|\WP_Error {
		\delete_transient( self::TRANSIENT );
		$token = \trim( $token );
		if ( '' === $token ) {
			\delete_option( self::OPTION );
			return self::status();
		}
		if ( 1 !== \preg_match( '/^[A-Za-z0-9._-]{8,200}$/D', $token ) ) {
			return new \WP_Error( 'cf65_fa_token', \__( 'Der API-Token hat ein ungültiges Format.', 'cf65-blocks' ), array( 'status' => 400 ) );
		}
		$access = self::request_access( $token );
		if ( \is_wp_error( $access ) ) {
			return $access;
		}
		if ( ! \array_intersect( array( 'svg_icons_pro', 'svg_icons_free' ), $access['scopes'] ) ) {
			return new \WP_Error( 'cf65_fa_scope', \__( 'Der Token hat keinen Zugriff auf SVG-Daten (Scope „svg_icons_free“ oder „svg_icons_pro“). Font Awesome schaltet ihn auf Anfrage frei.', 'cf65-blocks' ), array( 'status' => 400 ) );
		}
		\update_option(
			self::OPTION,
			array(
				'token'  => $token,
				'scopes' => $access['scopes'],
			),
			false
		);
		\set_transient( self::TRANSIENT, $access['token'], $access['expires'] );
		return self::status();
	}

	/**
	 * Holt einen Zugriffstoken.
	 *
	 * @param string $token API-Token.
	 * @return array{token: string, expires: int, scopes: list<string>}|\WP_Error
	 */
	private static function request_access( string $token ): array|\WP_Error {
		$response = \wp_remote_post(
			self::API . '/token',
			array(
				'timeout' => 10,
				'headers' => array( 'Authorization' => 'Bearer ' . $token ),
			)
		);
		if ( \is_wp_error( $response ) ) {
			return new \WP_Error( 'cf65_fa_unreachable', \__( 'Font Awesome ist nicht erreichbar.', 'cf65-blocks' ), array( 'status' => 502 ) );
		}
		$data = \json_decode( (string) \wp_remote_retrieve_body( $response ), true );
		if ( 200 !== \wp_remote_retrieve_response_code( $response ) || ! \is_array( $data ) || ! \is_string( $data['access_token'] ?? null ) ) {
			return new \WP_Error( 'cf65_fa_token', \__( 'Font Awesome hat den API-Token abgelehnt.', 'cf65-blocks' ), array( 'status' => 400 ) );
		}
		$expires = \is_int( $data['expires_in'] ?? null ) ? $data['expires_in'] : 3600;
		return array(
			'token'   => $data['access_token'],
			// Etwas früher erneuern als nötig.
			'expires' => \max( 60, $expires - 120 ),
			'scopes'  => \is_array( $data['scopes'] ?? null ) ? \array_values( \array_filter( $data['scopes'], 'is_string' ) ) : array(),
		);
	}

	/**
	 * Gültiger Zugriffstoken (zwischengespeichert).
	 *
	 * @return string|\WP_Error
	 */
	private static function access_token(): string|\WP_Error {
		$cached = \get_transient( self::TRANSIENT );
		if ( \is_string( $cached ) && '' !== $cached ) {
			return $cached;
		}
		$token = self::settings()['token'];
		if ( '' === $token ) {
			return new \WP_Error( 'cf65_fa_disconnected', \__( 'Font Awesome ist nicht verbunden.', 'cf65-blocks' ), array( 'status' => 400 ) );
		}
		$access = self::request_access( $token );
		if ( \is_wp_error( $access ) ) {
			return $access;
		}
		\set_transient( self::TRANSIENT, $access['token'], $access['expires'] );
		return $access['token'];
	}

	/**
	 * Sucht Icons und liefert sie im gewählten Stil (nur, was der Token
	 * darf).
	 *
	 * @param string $query  Suchbegriff.
	 * @param string $family Familie.
	 * @param string $style  Stil.
	 * @param int    $page   Seite.
	 * @return array{page: int, pages: int, icons: list<array{id: string, label: string, prefix: string, icon: array{v: string, e: list<array{string, array<string, string>}>}}>}|\WP_Error
	 */
	public static function search( string $query, string $family, string $style, int $page ): array|\WP_Error {
		$filter = self::filter( $family, $style );
		if ( null === $filter ) {
			return new \WP_Error( 'cf65_fa_style', \__( 'Unbekannter Stil.', 'cf65-blocks' ), array( 'status' => 400 ) );
		}
		$data = self::query(
			'query($v: String!, $q: String!, $p: Int) { searchPaginated(version: $v, query: $q, page: $p, pageSize: ' . self::PAGE_SIZE . ') { page totalPageCount icons { id label svgs(filter: ' . $filter . ') { familyStyle { prefix } width height pathData } } } }',
			array(
				'v' => self::VERSION,
				'q' => \mb_substr( \trim( $query ), 0, 100 ),
				'p' => \max( 1, \min( 100, $page ) ),
			)
		);
		if ( \is_wp_error( $data ) ) {
			return $data;
		}
		$result = \is_array( $data['searchPaginated'] ?? null ) ? $data['searchPaginated'] : array();
		$icons  = array();
		foreach ( \is_array( $result['icons'] ?? null ) ? $result['icons'] : array() as $entry ) {
			$icon = \is_array( $entry ) ? self::convert( $entry, $family ) : null;
			if ( null !== $icon ) {
				$icons[] = $icon;
			}
		}
		return array(
			'page'  => \is_int( $result['page'] ?? null ) ? $result['page'] : 1,
			'pages' => \is_int( $result['totalPageCount'] ?? null ) ? $result['totalPageCount'] : 1,
			'icons' => $icons,
		);
	}

	/**
	 * Übernimmt ein Icon als eigenes Icon.
	 *
	 * @param string $id     Name bei Font Awesome.
	 * @param string $family Familie.
	 * @param string $style  Stil.
	 * @return array{name: string, icon: array<string, mixed>}|\WP_Error
	 */
	public static function add( string $id, string $family, string $style ): array|\WP_Error {
		if ( 1 !== \preg_match( self::ID_PATTERN, $id ) ) {
			return new \WP_Error( 'cf65_fa_icon', \__( 'Unbekanntes Icon.', 'cf65-blocks' ), array( 'status' => 400 ) );
		}
		$found = self::search( $id, $family, $style, 1 );
		if ( \is_wp_error( $found ) ) {
			return $found;
		}
		foreach ( $found['icons'] as $icon ) {
			if ( $icon['id'] !== $id ) {
				continue;
			}
			$name  = CustomIcons::PREFIX . 'fa-' . $icon['prefix'] . '-' . $id;
			$saved = CustomIcons::add(
				$name,
				array(
					'g' => 'custom',
					't' => 'f',
					'l' => $icon['label'],
					'v' => $icon['icon']['v'],
					'e' => $icon['icon']['e'],
				)
			);
			if ( \is_wp_error( $saved ) ) {
				return $saved;
			}
			return array(
				'name' => $name,
				'icon' => $saved,
			);
		}
		return new \WP_Error( 'cf65_fa_icon', \__( 'Dieses Icon gibt es in diesem Stil nicht oder nicht für diesen Token.', 'cf65-blocks' ), array( 'status' => 404 ) );
	}

	/**
	 * GraphQL-Filter für eine Familie und einen Stil (nur bekannte Werte).
	 *
	 * @param string $family Familie.
	 * @param string $style  Stil.
	 */
	private static function filter( string $family, string $style ): ?string {
		if ( ! \in_array( $family, self::FAMILIES, true ) || ! \in_array( $style, self::STYLES, true ) ) {
			return null;
		}
		return '{ familyStyles: [{ family: ' . \strtoupper( \str_replace( '-', '_', $family ) ) . ', style: ' . \strtoupper( $style ) . ' }] }';
	}

	/**
	 * Ein Treffer → Icon-Daten (über SvgImporter, wie hochgeladene Dateien).
	 *
	 * @param array<mixed> $entry  Treffer der API.
	 * @param string       $family Familie (Duotone: erste Form halb transparent).
	 * @return array{id: string, label: string, prefix: string, icon: array{v: string, e: list<array{string, array<string, string>}>}}|null
	 */
	public static function convert( array $entry, string $family ): ?array {
		$id  = $entry['id'] ?? null;
		$svg = \is_array( $entry['svgs'] ?? null ) ? ( $entry['svgs'][0] ?? null ) : null;
		if ( ! \is_string( $id ) || 1 !== \preg_match( self::ID_PATTERN, $id ) || ! \is_array( $svg ) ) {
			return null;
		}
		$prefix = \is_array( $svg['familyStyle'] ?? null ) ? ( $svg['familyStyle']['prefix'] ?? null ) : null;
		$width  = $svg['width'] ?? null;
		$height = $svg['height'] ?? null;
		$paths  = \is_array( $svg['pathData'] ?? null ) ? \array_values( \array_filter( $svg['pathData'], 'is_string' ) ) : array();
		if ( ! \is_string( $prefix ) || 1 !== \preg_match( self::PREFIX_PATTERN, $prefix ) || ! \is_int( $width ) || ! \is_int( $height ) || array() === $paths ) {
			return null;
		}
		$duo    = \str_contains( $family, 'duo' ) && \count( $paths ) > 1;
		$markup = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' . $width . ' ' . $height . '">';
		foreach ( $paths as $index => $d ) {
			$markup .= '<path d="' . \htmlspecialchars( $d, ENT_QUOTES | ENT_XML1, 'UTF-8' ) . '"' . ( $duo && 0 === $index ? ' opacity=".4"' : '' ) . '/>';
		}
		$parsed = SvgImporter::parse( $markup . '</svg>' );
		if ( \is_string( $parsed ) ) {
			return null;
		}
		$label = \is_string( $entry['label'] ?? null ) ? \mb_substr( \trim( \sanitize_text_field( $entry['label'] ) ), 0, 60 ) : '';
		return array(
			'id'     => $id,
			'label'  => '' === $label ? $id : $label,
			'prefix' => $prefix,
			'icon'   => array(
				'v' => $parsed['v'],
				'e' => $parsed['e'],
			),
		);
	}

	/**
	 * GraphQL-Anfrage mit Zugriffstoken.
	 *
	 * @param string               $query     Abfrage.
	 * @param array<string, mixed> $variables Variablen.
	 * @return array<mixed>|\WP_Error Feld `data`.
	 */
	private static function query( string $query, array $variables ): array|\WP_Error {
		$token = self::access_token();
		if ( \is_wp_error( $token ) ) {
			return $token;
		}
		$response = \wp_remote_post(
			self::API,
			array(
				'timeout' => 15,
				'headers' => array(
					'Authorization' => 'Bearer ' . $token,
					'Content-Type'  => 'application/json',
				),
				'body'    => (string) \wp_json_encode(
					array(
						'query'     => $query,
						'variables' => $variables,
					)
				),
			)
		);
		if ( \is_wp_error( $response ) ) {
			return new \WP_Error( 'cf65_fa_unreachable', \__( 'Font Awesome ist nicht erreichbar.', 'cf65-blocks' ), array( 'status' => 502 ) );
		}
		$code = \wp_remote_retrieve_response_code( $response );
		if ( 401 === $code || 403 === $code ) {
			\delete_transient( self::TRANSIENT );
		}
		$body = \json_decode( (string) \wp_remote_retrieve_body( $response ), true );
		if ( 200 !== $code || ! \is_array( $body ) || ! \is_array( $body['data'] ?? null ) ) {
			return new \WP_Error( 'cf65_fa_failed', \__( 'Die Suche bei Font Awesome ist fehlgeschlagen.', 'cf65-blocks' ), array( 'status' => 502 ) );
		}
		// Einzelne „unauthorized“-Fehler (Stil nicht im Abo) sind keine Störung:
		// Diese Treffer haben dann keine SVG-Daten und entfallen.
		return $body['data'];
	}

	/**
	 * REST-Routen.
	 */
	public function register_routes(): void {
		$editor = static fn (): bool => \current_user_can( self::CAPABILITY );
		$style  = array(
			'family' => array(
				'type'     => 'string',
				'required' => true,
				'enum'     => self::FAMILIES,
			),
			'style'  => array(
				'type'     => 'string',
				'required' => true,
				'enum'     => self::STYLES,
			),
		);
		\register_rest_route(
			'cf65-blocks/v1',
			'/fontawesome/search',
			array(
				'methods'             => 'GET',
				'callback'            => static function ( \WP_REST_Request $request ): \WP_REST_Response|\WP_Error {
					$result = self::search( (string) $request->get_param( 'query' ), (string) $request->get_param( 'family' ), (string) $request->get_param( 'style' ), (int) $request->get_param( 'page' ) );
					return \is_wp_error( $result ) ? $result : new \WP_REST_Response( $result );
				},
				'permission_callback' => $editor,
				'args'                => $style + array(
					'query' => array(
						'type'      => 'string',
						'required'  => true,
						'minLength' => 1,
						'maxLength' => 100,
					),
					'page'  => array(
						'type'    => 'integer',
						'default' => 1,
						'minimum' => 1,
						'maximum' => 100,
					),
				),
			)
		);
		\register_rest_route(
			'cf65-blocks/v1',
			'/fontawesome/icons',
			array(
				'methods'             => 'POST',
				'callback'            => static function ( \WP_REST_Request $request ): \WP_REST_Response|\WP_Error {
					$result = self::add( (string) $request->get_param( 'id' ), (string) $request->get_param( 'family' ), (string) $request->get_param( 'style' ) );
					return \is_wp_error( $result ) ? $result : new \WP_REST_Response( $result, 201 );
				},
				'permission_callback' => $editor,
				'args'                => $style + array(
					'id' => array(
						'type'     => 'string',
						'required' => true,
						'pattern'  => '^[a-z0-9][a-z0-9-]{0,47}$',
					),
				),
			)
		);
		\register_rest_route(
			'cf65-blocks/v1',
			'/fontawesome/connect',
			array(
				'methods'             => 'POST',
				'callback'            => static function ( \WP_REST_Request $request ): \WP_REST_Response|\WP_Error {
					$result = self::connect( (string) $request->get_param( 'token' ) );
					return \is_wp_error( $result ) ? $result : new \WP_REST_Response( $result );
				},
				'permission_callback' => static fn (): bool => \current_user_can( 'manage_options' ),
				'args'                => array(
					'token' => array(
						'type'      => 'string',
						'required'  => true,
						'maxLength' => 200,
					),
				),
			)
		);
	}
}
