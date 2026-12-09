<?php
/**
 * Plugin Name: cf65 Test Font Awesome
 * Description: Simuliert die Font-Awesome-API für E2E-Tests (nur wp-env, nicht im Release-ZIP).
 *
 * - Token `E2E-PRO-TOKEN`: Scopes Free und Pro; `E2E-KITS-ONLY`: ohne SVG-Scope;
 *   alles andere wird abgelehnt.
 * - Suche liefert `house` und `house-chimney` (Stil Light mit anderer Form).
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

add_filter(
	'pre_http_request',
	static function ( $response, array $args, string $url ) {
		if ( ! str_starts_with( $url, 'https://api.fontawesome.com' ) ) {
			return $response;
		}
		$reply = static fn ( int $code, array $body ): array => array(
			'headers'  => array(),
			'body'     => (string) wp_json_encode( $body ),
			'response' => array(
				'code'    => $code,
				'message' => '',
			),
			'cookies'  => array(),
			'filename' => null,
		);
		$auth  = (string) ( $args['headers']['Authorization'] ?? '' );

		if ( 'https://api.fontawesome.com/token' === $url ) {
			$scopes = array(
				'Bearer E2E-PRO-TOKEN' => array( 'public', 'kits_read', 'svg_icons_free', 'svg_icons_pro' ),
				'Bearer E2E-KITS-ONLY' => array( 'public', 'kits_read' ),
			);
			return isset( $scopes[ $auth ] )
				? $reply(
					200,
					array(
						'access_token' => 'e2e.access',
						'expires_in'   => 3600,
						'scopes'       => $scopes[ $auth ],
						'token_type'   => 'Bearer',
					)
				)
				: $reply( 401, array( 'error' => 'unauthorized' ) );
		}

		if ( 'Bearer e2e.access' !== $auth ) {
			return $reply( 401, array( 'error' => 'unauthorized' ) );
		}
		$body  = json_decode( (string) ( $args['body'] ?? '' ), true );
		$query = is_array( $body ) ? (string) ( $body['query'] ?? '' ) : '';
		$light = str_contains( $query, 'style: LIGHT' );
		$hit   = static fn ( string $id, string $label ): array => array(
			'id'    => $id,
			'label' => $label,
			'svgs'  => array(
				array(
					'familyStyle' => array( 'prefix' => $light ? 'fal' : 'fas' ),
					'width'       => 576,
					'height'      => 512,
					'pathData'    => array( $light ? 'M10 10h500v400H10z' : 'M0 256L288 0l288 256v256H0z' ),
				),
			),
		);
		return $reply(
			200,
			array(
				'data' => array(
					'searchPaginated' => array(
						'page'           => 1,
						'totalPageCount' => 1,
						'icons'          => array( $hit( 'house', 'House' ), $hit( 'house-chimney', 'House Chimney' ) ),
					),
				),
			)
		);
	},
	10,
	3
);
