<?php
/**
 * REST-Routen für den Editor des Posts-Blocks (nur mit `edit_posts`):
 * - GET  cf65-blocks/v1/posts/sort-fields?postType=…  → sortierbare Felder
 * - POST cf65-blocks/v1/posts/preview { attributes, postId } → Beiträge
 *   der echten Abfrage (IDs), für die Vorschau des Item-Templates.
 *
 * Öffentliche Routen gibt es bewusst keine: Besucher blättern über
 * Seiten-URLs ({@see Pagination}).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Posts;

/**
 * Editor-Routen des Posts-Blocks.
 */
final class RestController {

	public const NAMESPACE = 'cf65-blocks/v1';

	/**
	 * Konstruktor.
	 *
	 * @param SortFields $sort_fields Sortierbare Felder.
	 */
	public function __construct( private readonly SortFields $sort_fields ) {}

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_action( 'rest_api_init', array( $this, 'register_routes' ) );
	}

	/**
	 * Routen registrieren.
	 */
	public function register_routes(): void {
		\register_rest_route(
			self::NAMESPACE,
			'/posts/sort-fields',
			array(
				'methods'             => 'GET',
				'callback'            => array( $this, 'sort_fields' ),
				'permission_callback' => array( $this, 'can_use' ),
				'args'                => array(
					'postType' => array(
						'type'     => 'string',
						'pattern'  => '^[a-z0-9_-]{1,20}$',
						'required' => true,
					),
				),
			)
		);
		\register_rest_route(
			self::NAMESPACE,
			'/posts/preview',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'preview' ),
				'permission_callback' => array( $this, 'can_use' ),
				'args'                => array(
					'attributes' => array(
						'type'     => 'object',
						'required' => true,
					),
					'postId'     => array(
						'type'    => 'integer',
						'minimum' => 0,
						'default' => 0,
					),
				),
			)
		);
	}

	/**
	 * Berechtigung: Beiträge bearbeiten dürfen.
	 */
	public function can_use(): bool {
		return \current_user_can( 'edit_posts' );
	}

	/**
	 * Sortierbare Felder eines Post-Typs.
	 *
	 * @param \WP_REST_Request $request Anfrage.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	public function sort_fields( \WP_REST_Request $request ): \WP_REST_Response {
		$type = (string) $request->get_param( 'postType' );
		$list = array();
		if ( \in_array( $type, QueryEnvironment::public_post_types(), true ) ) {
			foreach ( $this->sort_fields->for_post_type( $type ) as $name => $label ) {
				$list[] = array(
					'name'  => $name,
					'label' => $label,
				);
			}
		}
		return new \WP_REST_Response( $list );
	}

	/**
	 * Beiträge der Abfrage (erste Seite) für die Vorschau.
	 *
	 * @param \WP_REST_Request $request Anfrage.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	public function preview( \WP_REST_Request $request ): \WP_REST_Response {
		$attributes = $request->get_param( 'attributes' );
		$builder    = new QueryBuilder(
			QueryEnvironment::from_wordpress( $this->sort_fields, (int) $request->get_param( 'postId' ) )
		);
		$args       = $builder->build( \is_array( $attributes ) ? $attributes : array() );
		if ( null === $args ) {
			return new \WP_REST_Response( array() );
		}
		$args['fields']        = 'ids';
		$args['no_found_rows'] = true;

		$list = array();
		foreach ( (array) ( new \WP_Query( $args ) )->posts as $id ) {
			if ( ! \is_int( $id ) && ! \is_numeric( $id ) ) {
				continue;
			}
			$list[] = array(
				'id'   => (int) $id,
				'type' => (string) \get_post_type( (int) $id ),
			);
		}
		return new \WP_REST_Response( $list );
	}
}
