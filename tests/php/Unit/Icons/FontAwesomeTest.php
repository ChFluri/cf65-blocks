<?php
/**
 * Tests für Font Awesome (API gemockt).
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Icons;

use Brain\Monkey\Functions;
use Cf65\Blocks\Icons\CustomIcons;
use Cf65\Blocks\Icons\FontAwesome;
use Cf65\Blocks\Tests\Unit\TestCase;

final class FontAwesomeTest extends TestCase {

	/**
	 * Optionen.
	 *
	 * @var array<string, mixed>
	 */
	private array $options = array();

	/**
	 * Gesendete Anfragen.
	 *
	 * @var list<array{url: string, args: array<string, mixed>}>
	 */
	private array $requests = array();

	/**
	 * Antworten der API (der Reihe nach).
	 *
	 * @var list<array{code: int, body: mixed}>
	 */
	private array $responses = array();

	protected function setUp(): void {
		parent::setUp();
		$this->options   = array();
		$this->requests  = array();
		$this->responses = array();
		Functions\when( '__' )->returnArg();
		Functions\when( 'sanitize_text_field' )->alias( static fn ( string $text ): string => \trim( \strip_tags( $text ) ) );
		Functions\when( 'is_wp_error' )->alias( static fn ( mixed $value ): bool => $value instanceof \WP_Error );
		Functions\when( 'wp_json_encode' )->alias( static fn ( mixed $value ): string|false => \json_encode( $value ) );
		Functions\when( 'get_option' )->alias( fn ( string $name, mixed $fallback = false ): mixed => $this->options[ $name ] ?? $fallback );
		Functions\when( 'update_option' )->alias(
			function ( string $name, mixed $value ): bool {
				$this->options[ $name ] = $value;
				return true;
			}
		);
		Functions\when( 'delete_option' )->alias(
			function ( string $name ): bool {
				unset( $this->options[ $name ] );
				return true;
			}
		);
		$transients = array();
		Functions\when( 'get_transient' )->alias( static fn ( string $name ): mixed => $transients[ $name ] ?? false );
		Functions\when( 'set_transient' )->justReturn( true );
		Functions\when( 'delete_transient' )->justReturn( true );
		Functions\when( 'wp_remote_post' )->alias(
			function ( string $url, array $args ): array {
				$this->requests[] = array(
					'url'  => $url,
					'args' => $args,
				);
				return \array_shift( $this->responses ) ?? array(
					'code' => 500,
					'body' => null,
				);
			}
		);
		Functions\when( 'wp_remote_retrieve_response_code' )->alias( static fn ( array $response ): int => $response['code'] );
		Functions\when( 'wp_remote_retrieve_body' )->alias( static fn ( array $response ): string => (string) \json_encode( $response['body'] ) );
	}

	/**
	 * Antwort der Token-Route.
	 *
	 * @param list<string> $scopes Scopes.
	 */
	private function token_response( array $scopes ): void {
		$this->responses[] = array(
			'code' => 200,
			'body' => array(
				'access_token' => 'abc.def',
				'expires_in'   => 3600,
				'scopes'       => $scopes,
				'token_type'   => 'Bearer',
			),
		);
	}

	public function test_connect_stores_token_and_scopes_but_never_exposes_the_token(): void {
		$this->token_response( array( 'public', 'svg_icons_free', 'svg_icons_pro' ) );

		$status = FontAwesome::connect( ' ABCDEF-1234-5678 ' );

		self::assertSame(
			array(
				'connected' => true,
				'pro'       => true,
				'scopes'    => array( 'public', 'svg_icons_free', 'svg_icons_pro' ),
			),
			$status
		);
		self::assertSame( 'https://api.fontawesome.com/token', $this->requests[0]['url'] );
		self::assertSame( 'Bearer ABCDEF-1234-5678', $this->requests[0]['args']['headers']['Authorization'] );
		self::assertSame( 'ABCDEF-1234-5678', $this->options[ FontAwesome::OPTION ]['token'] );
		self::assertStringNotContainsString( 'ABCDEF', (string) \json_encode( FontAwesome::status() ) );
	}

	public function test_connect_rejects_tokens_without_svg_scope_and_bad_tokens(): void {
		$this->token_response( array( 'public', 'kits_read' ) );
		$result = FontAwesome::connect( 'ABCDEF-1234-5678' );
		self::assertInstanceOf( \WP_Error::class, $result );
		self::assertSame( 'cf65_fa_scope', $result->get_error_code() );
		self::assertArrayNotHasKey( FontAwesome::OPTION, $this->options );

		$this->responses[] = array(
			'code' => 401,
			'body' => array( 'error' => 'unauthorized' ),
		);
		$result = FontAwesome::connect( 'ABCDEF-1234-5678' );
		self::assertInstanceOf( \WP_Error::class, $result );
		self::assertSame( 'cf65_fa_token', $result->get_error_code() );

		self::assertInstanceOf( \WP_Error::class, FontAwesome::connect( 'bad token"}' ) );
	}

	public function test_empty_token_disconnects(): void {
		$this->options[ FontAwesome::OPTION ] = array(
			'token'  => 'ABCDEF-1234-5678',
			'scopes' => array( 'svg_icons_free' ),
		);

		self::assertFalse( FontAwesome::connect( '' )['connected'] );
		self::assertArrayNotHasKey( FontAwesome::OPTION, $this->options );
		self::assertSame( array(), $this->requests );
	}

	public function test_convert_goes_through_the_svg_importer(): void {
		$entry = array(
			'id'    => 'mug-saucer',
			'label' => '<b>Mug Saucer</b>',
			'svgs'  => array(
				array(
					'familyStyle' => array( 'prefix' => 'fad' ),
					'width'       => 640,
					'height'      => 512,
					'pathData'    => array( 'M0 0h10v10z', 'M1 1L9 9' ),
				),
			),
		);

		$icon = FontAwesome::convert( $entry, 'duotone' );

		self::assertNotNull( $icon );
		self::assertSame( 'mug-saucer', $icon['id'] );
		self::assertSame( 'Mug Saucer', $icon['label'] );
		self::assertSame( 'fad', $icon['prefix'] );
		self::assertSame( '0 0 640 512', $icon['icon']['v'] );
		// Duotone: erste Form halb transparent.
		self::assertSame( array( 'path', array( 'd' => 'M0 0h10v10z', 'opacity' => '0.4' ) ), $icon['icon']['e'][0] );
		self::assertSame( array( 'path', array( 'd' => 'M1 1L9 9' ) ), $icon['icon']['e'][1] );

		// Manipulierte Pfaddaten werden nicht zu Markup, das Icon entfällt.
		$bad                           = $entry;
		$bad['svgs'][0]['pathData'][1] = 'M1 1"/><script>alert(1)</script><path d="M2 2';
		self::assertNull( FontAwesome::convert( $bad, 'duotone' ) );

		self::assertNull( FontAwesome::convert( array( 'id' => 'x', 'svgs' => null ), 'classic' ) );
		self::assertNull( FontAwesome::convert( array( 'id' => '../x' ) + $entry, 'classic' ) );
		$entry['svgs'][0]['familyStyle']['prefix'] = 'evil" onload';
		self::assertNull( FontAwesome::convert( $entry, 'classic' ) );
	}

	public function test_search_sends_only_known_family_and_style(): void {
		$this->options[ FontAwesome::OPTION ] = array(
			'token'  => 'ABCDEF-1234-5678',
			'scopes' => array( 'svg_icons_free' ),
		);
		$this->token_response( array( 'svg_icons_free' ) );
		$this->responses[] = array(
			'code' => 200,
			'body' => array(
				'data'   => array(
					'searchPaginated' => array(
						'page'           => 1,
						'totalPageCount' => 3,
						'icons'          => array(
							array(
								'id'    => 'star',
								'label' => 'Star',
								'svgs'  => array(
									array(
										'familyStyle' => array( 'prefix' => 'fass' ),
										'width'       => 576,
										'height'      => 512,
										'pathData'    => array( 'M1 1L9 9' ),
									),
								),
							),
							// Stil nicht im Abo: keine SVG-Daten.
							array(
								'id'    => 'star-half',
								'label' => 'Star Half',
								'svgs'  => null,
							),
						),
					),
				),
				'errors' => array( array( 'message' => 'unauthorized' ) ),
			),
		);

		$result = FontAwesome::search( 'star', 'sharp-duotone', 'solid', 1 );

		self::assertIsArray( $result );
		self::assertSame( 3, $result['pages'] );
		self::assertSame( array( 'star' ), \array_column( $result['icons'], 'id' ) );
		$body = \json_decode( (string) $this->requests[1]['args']['body'], true );
		self::assertStringContainsString( '{ familyStyles: [{ family: SHARP_DUOTONE, style: SOLID }] }', $body['query'] );
		self::assertSame( 'star', $body['variables']['q'] );
		self::assertSame( 'Bearer abc.def', $this->requests[1]['args']['headers']['Authorization'] );

		$bad = FontAwesome::search( 'star', 'CLASSIC } evil', 'solid', 1 );
		self::assertInstanceOf( \WP_Error::class, $bad );
		self::assertCount( 2, $this->requests );
	}

	public function test_add_stores_the_exact_icon_as_custom_icon(): void {
		$this->options[ FontAwesome::OPTION ] = array(
			'token'  => 'ABCDEF-1234-5678',
			'scopes' => array( 'svg_icons_free' ),
		);
		$this->token_response( array( 'svg_icons_free' ) );
		$hit               = static fn ( string $id ): array => array(
			'id'    => $id,
			'label' => \ucfirst( $id ),
			'svgs'  => array(
				array(
					'familyStyle' => array( 'prefix' => 'fas' ),
					'width'       => 512,
					'height'      => 512,
					'pathData'    => array( 'M1 1L9 9' ),
				),
			),
		);
		$this->responses[] = array(
			'code' => 200,
			'body' => array(
				'data' => array(
					'searchPaginated' => array(
						'page'           => 1,
						'totalPageCount' => 1,
						'icons'          => array( $hit( 'house-chimney' ), $hit( 'house' ) ),
					),
				),
			),
		);

		$result = FontAwesome::add( 'house', 'classic', 'solid' );

		self::assertIsArray( $result );
		self::assertSame( 'custom-fa-fas-house', $result['name'] );
		self::assertSame( array( 'custom-fa-fas-house' ), \array_keys( CustomIcons::all() ) );
		self::assertSame( 'House', CustomIcons::all()['custom-fa-fas-house']['l'] );
		self::assertInstanceOf( \WP_Error::class, FontAwesome::add( '../x', 'classic', 'solid' ) );
	}
}
