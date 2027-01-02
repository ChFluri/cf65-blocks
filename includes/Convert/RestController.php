<?php
/**
 * Sammelumwandlung: Inhalte mit Blöcken von Stackable oder Greenshift finden, lesen, ersetzen und
 * zurücksetzen (Tab „Umwandeln“ der Einstellungsseite). Umgewandelt wird im
 * Browser (`src/convert`), der Server speichert nur.
 *
 * - GET  cf65-blocks/v1/convert               → betroffene Inhalte
 * - GET  cf65-blocks/v1/convert/{id}          → Inhalt mit Prüfsumme
 * - POST cf65-blocks/v1/convert/{id}          { content, hash } → speichern
 * - POST cf65-blocks/v1/convert/{id}/restore  { force } → zurücksetzen
 *
 * Alle Routen verlangen `manage_options`, die Routen zu einem Inhalt dazu
 * `edit_post`; Speichern und Zurücksetzen auch `unfiltered_html`, weil
 * WordPress sonst eigenes CSS und HTML des Inhalts verändern würde.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Convert;

/**
 * Routen der Sammelumwandlung.
 */
final class RestController {

	public const NAMESPACE = 'cf65-blocks/v1';

	/** Inhalt vor der Umwandlung: `{content, hash}` (hash = umgewandelter Stand). */
	public const BACKUP_META = '_cf65_blocks_convert_backup';

	/** Anfang der Blöcke, die sich umwandeln lassen (siehe `src/convert/build.js`). */
	private const MARKERS = array( '<!-- wp:stackable/', '<!-- wp:greenshift-blocks/' );

	private const MAX_POSTS = 1000;

	/** Status, die nicht umgewandelt werden (Revisionen haben `inherit`). */
	private const SKIPPED_STATUS = array( 'trash', 'auto-draft', 'inherit' );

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
		$id = array(
			'type'     => 'integer',
			'minimum'  => 1,
			'required' => true,
		);
		\register_rest_route(
			self::NAMESPACE,
			'/convert',
			array(
				'methods'             => 'GET',
				'callback'            => array( $this, 'index' ),
				'permission_callback' => static fn (): bool => \current_user_can( 'manage_options' ),
			)
		);
		\register_rest_route(
			self::NAMESPACE,
			'/convert/(?P<id>\d+)',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => array( $this, 'read' ),
					'permission_callback' => static fn ( \WP_REST_Request $request ): bool => self::can_edit( $request, false ),
					'args'                => array( 'id' => $id ),
				),
				array(
					'methods'             => 'POST',
					'callback'            => array( $this, 'save' ),
					'permission_callback' => static fn ( \WP_REST_Request $request ): bool => self::can_edit( $request, true ),
					'args'                => array(
						'id'      => $id,
						'content' => array(
							'type'      => 'string',
							'minLength' => 1,
							'required'  => true,
						),
						'hash'    => array(
							'type'     => 'string',
							'required' => true,
						),
					),
				),
			)
		);
		\register_rest_route(
			self::NAMESPACE,
			'/convert/(?P<id>\d+)/restore',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'restore' ),
				'permission_callback' => static fn ( \WP_REST_Request $request ): bool => self::can_edit( $request, true ),
				'args'                => array(
					'id'    => $id,
					'force' => array(
						'type'    => 'boolean',
						'default' => false,
					),
				),
			)
		);
	}

	/**
	 * Berechtigung für einen Inhalt.
	 *
	 * @param \WP_REST_Request $request Anfrage.
	 * @param bool             $write   Ob gespeichert wird.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	private static function can_edit( \WP_REST_Request $request, bool $write ): bool {
		return \current_user_can( 'manage_options' )
			&& \current_user_can( 'edit_post', (int) $request->get_param( 'id' ) )
			&& ( ! $write || \current_user_can( 'unfiltered_html' ) );
	}

	/**
	 * Prüfsumme eines Inhalts.
	 *
	 * @param string $content Inhalt.
	 */
	public static function hash( string $content ): string {
		return \hash( 'sha256', $content );
	}

	/**
	 * Ob Blöcke enthalten sind, die sich umwandeln lassen.
	 *
	 * @param string $content Inhalt.
	 */
	public static function has_foreign( string $content ): bool {
		foreach ( self::MARKERS as $marker ) {
			if ( \str_contains( $content, $marker ) ) {
				return true;
			}
		}
		return false;
	}

	/**
	 * Inhalte mit umwandelbaren Blöcken und bereits umgewandelte.
	 */
	public function index(): \WP_REST_Response {
		global $wpdb;

		$skipped = \implode( ',', \array_fill( 0, \count( self::SKIPPED_STATUS ), '%s' ) );
		$matches = \implode( ' OR ', \array_fill( 0, \count( self::MARKERS ), 'p.post_content LIKE %s' ) );
		$sql     = "SELECT p.ID FROM {$wpdb->posts} p WHERE p.post_type <> 'revision' AND p.post_status NOT IN ($skipped)
			AND ( $matches OR EXISTS ( SELECT 1 FROM {$wpdb->postmeta} m WHERE m.post_id = p.ID AND m.meta_key = %s ) )
			ORDER BY p.post_type, p.post_title, p.ID LIMIT %d";
		// phpcs:disable WordPress.DB.DirectDatabaseQuery, WordPress.DB.PreparedSQL -- Suche im Inhalt gibt es nicht als API; Platzhalter kommen aus der Konstante.
		$ids = $wpdb->get_col(
			(string) $wpdb->prepare(
				$sql,
				array(
					...self::SKIPPED_STATUS,
					...\array_map( static fn( string $marker ): string => '%' . $wpdb->esc_like( $marker ) . '%', self::MARKERS ),
					self::BACKUP_META,
					self::MAX_POSTS,
				)
			)
		);
		// phpcs:enable

		$list = array();
		foreach ( $ids as $id ) {
			$post = \get_post( (int) $id );
			if ( $post instanceof \WP_Post && \current_user_can( 'edit_post', $post->ID ) ) {
				$list[] = self::describe( $post );
			}
		}
		return new \WP_REST_Response(
			array(
				'items'   => $list,
				'canSave' => \current_user_can( 'unfiltered_html' ),
				// Block-Widgets liegen in einer Option, nicht in einem Inhalt.
				'widgets' => self::has_foreign( (string) \wp_json_encode( \get_option( 'widget_block', array() ), JSON_UNESCAPED_SLASHES ) ),
			)
		);
	}

	/**
	 * Inhalt lesen.
	 *
	 * @param \WP_REST_Request $request Anfrage.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	public function read( \WP_REST_Request $request ): \WP_REST_Response|\WP_Error {
		$post = self::post( $request );
		return $post instanceof \WP_Post
			? new \WP_REST_Response(
				array(
					'content' => $post->post_content,
					'hash'    => self::hash( $post->post_content ),
				)
			)
			: $post;
	}

	/**
	 * Umgewandelten Inhalt speichern; der bisherige bleibt als Sicherung.
	 *
	 * @param \WP_REST_Request $request Anfrage.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	public function save( \WP_REST_Request $request ): \WP_REST_Response|\WP_Error {
		$post = self::post( $request );
		if ( ! $post instanceof \WP_Post ) {
			return $post;
		}
		if ( ! \hash_equals( self::hash( $post->post_content ), (string) $request->get_param( 'hash' ) ) ) {
			return new \WP_Error( 'cf65_changed', \__( 'Der Inhalt wurde inzwischen geändert. Bitte neu suchen.', 'cf65-blocks' ), array( 'status' => 409 ) );
		}
		$original = $post->post_content;
		$previous = \get_post_meta( $post->ID, self::BACKUP_META, true );
		if ( ! self::store_backup( $post->ID, $original, '' ) ) {
			return new \WP_Error( 'cf65_backup_failed', \__( 'Die Sicherung konnte nicht gespeichert werden, der Inhalt ist unverändert.', 'cf65-blocks' ), array( 'status' => 500 ) );
		}
		$saved = self::write( $post, (string) $request->get_param( 'content' ) );
		if ( $saved instanceof \WP_Error ) {
			if ( \is_array( $previous ) ) {
				\update_post_meta( $post->ID, self::BACKUP_META, \wp_slash( $previous ) );
			} else {
				\delete_post_meta( $post->ID, self::BACKUP_META );
			}
			return $saved;
		}
		self::store_backup( $post->ID, $original, self::hash( $saved->post_content ) );
		return new \WP_REST_Response( self::describe( $saved ) );
	}

	/**
	 * Stand vor der Umwandlung wiederherstellen.
	 *
	 * @param \WP_REST_Request $request Anfrage.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	public function restore( \WP_REST_Request $request ): \WP_REST_Response|\WP_Error {
		$post = self::post( $request );
		if ( ! $post instanceof \WP_Post ) {
			return $post;
		}
		$backup = \get_post_meta( $post->ID, self::BACKUP_META, true );
		if ( ! \is_array( $backup ) || ! \is_string( $backup['content'] ?? null ) ) {
			return new \WP_Error( 'cf65_no_backup', \__( 'Zu diesem Inhalt gibt es keine Sicherung.', 'cf65-blocks' ), array( 'status' => 404 ) );
		}
		if ( true !== $request->get_param( 'force' ) && self::hash( $post->post_content ) !== ( $backup['hash'] ?? null ) ) {
			return new \WP_Error( 'cf65_edited', \__( 'Der Inhalt wurde nach der Umwandlung bearbeitet. Diese Änderungen gehen beim Zurücksetzen verloren.', 'cf65-blocks' ), array( 'status' => 409 ) );
		}
		$saved = self::write( $post, $backup['content'] );
		if ( $saved instanceof \WP_Error ) {
			return $saved;
		}
		\delete_post_meta( $post->ID, self::BACKUP_META );
		return new \WP_REST_Response( self::describe( $saved ) );
	}

	/**
	 * Inhalt zur Anfrage.
	 *
	 * @param \WP_REST_Request $request Anfrage.
	 * @phpstan-param \WP_REST_Request<array<string, mixed>> $request
	 */
	private static function post( \WP_REST_Request $request ): \WP_Post|\WP_Error {
		$post = \get_post( (int) $request->get_param( 'id' ) );
		return $post instanceof \WP_Post && 'revision' !== $post->post_type && ! \in_array( $post->post_status, self::SKIPPED_STATUS, true )
			? $post
			: new \WP_Error( 'cf65_not_found', \__( 'Der Inhalt wurde nicht gefunden.', 'cf65-blocks' ), array( 'status' => 404 ) );
	}

	/**
	 * Speichert die Sicherung und prüft sie.
	 *
	 * @param int    $id      Inhalt.
	 * @param string $content Bisheriger Inhalt.
	 * @param string $hash    Prüfsumme des umgewandelten Stands.
	 */
	private static function store_backup( int $id, string $content, string $hash ): bool {
		$backup = array(
			'content' => $content,
			'hash'    => $hash,
		);
		\update_post_meta( $id, self::BACKUP_META, \wp_slash( $backup ) );
		return \get_post_meta( $id, self::BACKUP_META, true ) === $backup;
	}

	/**
	 * Schreibt den Inhalt. Der bisherige Stand wird vorher als Revision
	 * gesichert: Importierte Inhalte haben oft noch keine.
	 *
	 * @param \WP_Post $post    Inhalt.
	 * @param string   $content Neuer Text.
	 */
	private static function write( \WP_Post $post, string $content ): \WP_Post|\WP_Error {
		if ( ! \function_exists( 'wp_check_post_lock' ) ) {
			require_once ABSPATH . 'wp-admin/includes/post.php';
		}
		$editor = \wp_check_post_lock( $post->ID );
		if ( false !== $editor ) {
			$user = \get_userdata( $editor );
			return new \WP_Error(
				'cf65_locked',
				/* translators: %s: Name der Person. */
				\sprintf( \__( '%s bearbeitet diesen Inhalt gerade.', 'cf65-blocks' ), false !== $user ? $user->display_name : '?' ),
				array( 'status' => 409 )
			);
		}
		\wp_save_post_revision( $post->ID );
		$result = \wp_update_post(
			\wp_slash(
				array(
					'ID'           => $post->ID,
					'post_content' => $content,
				)
			),
			true
		);
		if ( $result instanceof \WP_Error ) {
			return $result;
		}
		$saved = \get_post( $post->ID );
		return $saved instanceof \WP_Post ? $saved : new \WP_Error( 'cf65_not_found', \__( 'Der Inhalt wurde nicht gefunden.', 'cf65-blocks' ), array( 'status' => 404 ) );
	}

	/**
	 * Zeile der Liste.
	 *
	 * @param \WP_Post $post Inhalt.
	 * @return array{id: int, title: string, type: string, status: string, edit: string, view: string, foreign: bool, converted: bool}
	 */
	private static function describe( \WP_Post $post ): array {
		$type   = \get_post_type_object( $post->post_type );
		$status = \get_post_status_object( $post->post_status );
		return array(
			'id'        => $post->ID,
			'title'     => $post->post_title,
			'type'      => null !== $type ? (string) $type->labels->name : $post->post_type,
			'status'    => 'publish' !== $post->post_status && null !== $status && \is_string( $status->label ) ? $status->label : '',
			'edit'      => (string) \get_edit_post_link( $post->ID, 'raw' ),
			'view'      => \is_post_type_viewable( $post->post_type ) ? (string) \get_permalink( $post ) : '',
			'foreign'   => self::has_foreign( $post->post_content ),
			'converted' => \is_array( \get_post_meta( $post->ID, self::BACKUP_META, true ) ),
		);
	}
}
