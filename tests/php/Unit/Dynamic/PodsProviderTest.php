<?php
/**
 * Tests für den Pods-Provider (mit nachgebautem Gateway, ohne Pods).
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Dynamic;

use Brain\Monkey\Functions;
use Cf65\Blocks\Dynamic\Field;
use Cf65\Blocks\Dynamic\ObjectRef;
use Cf65\Blocks\Dynamic\Providers\PodsGateway;
use Cf65\Blocks\Dynamic\Providers\PodsProvider;
use Cf65\Blocks\Tests\Unit\TestCase;

final class PodsProviderTest extends TestCase {

	/**
	 * Gelesene Werte: [Feld, Modus].
	 *
	 * @var list<array{string, string}>
	 */
	private array $reads = array();

	protected function setUp(): void {
		parent::setUp();
		Functions\when( '__' )->returnArg();
		Functions\when( 'get_post_type' )->justReturn( 'post' );

		// 20 privat, 30 öffentlich.
		Functions\when( 'get_post' )->alias(
			static function ( int $id ): \WP_Post {
				$post     = \Mockery::mock( \WP_Post::class );
				$post->ID = $id;
				return $post;
			}
		);
		Functions\when( 'current_user_can' )->justReturn( false );
		Functions\when( 'post_password_required' )->justReturn( false );
		Functions\when( 'is_post_publicly_viewable' )->alias( static fn ( \WP_Post $post ): bool => 30 === $post->ID );
		Functions\when( 'get_the_title' )->alias( static fn ( int $id ): string => 'Beitrag ' . $id );
	}

	private static function post( int $id = 10 ): ObjectRef {
		return new ObjectRef( ObjectRef::TYPE_POST, $id, 'post' );
	}

	/**
	 * @param string $name        Name.
	 * @param string $type        Pods-Typ.
	 * @param string $pick_object Relationsziel.
	 * @param string $file_type   Dateityp.
	 * @return array{name: string, label: string, type: string, pick_object: string, file_type: string}
	 */
	public static function field( string $name, string $type, string $pick_object = '', string $file_type = '' ): array {
		return array(
			'name'        => $name,
			'label'       => 'hund' === $name ? '' : \ucfirst( $name ),
			'type'        => $type,
			'pick_object' => $pick_object,
			'file_type'   => $file_type,
		);
	}

	private function provider(): PodsProvider {
		$test    = $this;
		$gateway = new class( $test ) extends PodsGateway {
			public function __construct( private readonly PodsProviderTest $test ) {}

			public function is_available(): bool {
				return true;
			}

			public function fields( string $pod, string $type = 'post_type' ): array {
				return match ( $type . ':' . $pod ) {
					'post_type:post'    => PodsProviderTest::pods_fields(),
					'taxonomy:category' => array( PodsProviderTest::field( 'farbe', 'color' ) ),
					default             => array(),
				};
			}

			public function value( string $pod, int $id, string $field, string $mode ): mixed {
				$this->test->record_read( $field, $mode );
				return 'category' === $pod ? ( 'farbe:display' === $field . ':' . $mode ? '#c00' : null ) : PodsProviderTest::pods_value( $field, $mode, $id );
			}
		};
		return new PodsProvider( $gateway );
	}

	/**
	 * Merkt sich einen Lesezugriff (vom Gateway aufgerufen).
	 *
	 * @param string $field Feld.
	 * @param string $mode  Modus.
	 */
	public function record_read( string $field, string $mode ): void {
		$this->reads[] = array( $field, $mode );
	}

	/**
	 * Felder des Pods `post`: alle unterstützten und einige ungültige.
	 *
	 * @return list<array{name: string, label: string, type: string, pick_object: string, file_type: string}>
	 */
	public static function pods_fields(): array {
		return array(
			self::field( 'untertitel', 'text' ),
			self::field( 'preis', 'currency' ),
			self::field( 'aktiv', 'boolean' ),
			self::field( 'start', 'date' ),
			self::field( 'webseite', 'website' ),
			self::field( 'bild', 'file', '', 'images' ),
			self::field( 'galerie', 'file', '', 'images-any' ),
			self::field( 'dokument', 'file', '', 'any' ),
			self::field( 'verwandt', 'pick', 'post_type' ),
			self::field( 'farben', 'pick', 'custom-simple' ),
			self::field( 'autor', 'pick', 'user' ),
			self::field( 'passwort', 'password' ),
			self::field( 'titel', 'heading' ),
			self::field( 'hund', 'text' ),
			self::field( 'mit.punkt', 'text' ),
			self::field( 'untertitel', 'website' ),
		);
	}

	/**
	 * Werte je Feld und Modus.
	 *
	 * @param string $field Feld.
	 * @param string $mode  Modus.
	 * @param int    $id    Objekt-ID.
	 */
	public static function pods_value( string $field, string $mode, int $id ): mixed {
		return match ( $field . ':' . $mode ) {
			'untertitel:display' => 'Sub ' . $id,
			'untertitel:raw'     => 'sub-roh',
			'preis:display'      => 'CHF 12.50',
			'preis:raw'          => '12.5',
			'aktiv:raw'          => '1',
			'start:display'      => '4. Dezember 2026',
			'start:raw'          => '2026-12-04',
			'webseite:raw'       => 'https://example.org/',
			'bild:ids'           => '5',
			'galerie:ids'        => array( 'x', '7', 8 ),
			'verwandt:ids'       => array( 20, '30' ),
			'farben:display'     => array( 'Rot', 'Blau' ),
			'farben:raw'         => array( 'r', 'b' ),
			default              => null,
		};
	}

	/**
	 * @param list<Field> $fields Felder.
	 * @return array<string, string> Name → Typ.
	 */
	private static function types( array $fields ): array {
		$types = array();
		foreach ( $fields as $field ) {
			$types[ $field->name ] = $field->type;
		}
		return $types;
	}

	public function test_fields_are_mapped_and_filtered(): void {
		$fields = $this->provider()->fields( self::post() );

		self::assertSame(
			array(
				'untertitel' => 'text',
				'preis'      => 'text',
				'aktiv'      => 'text',
				'start'      => 'text',
				'webseite'   => 'url',
				'bild'       => 'image',
				'galerie'    => 'image',
				'verwandt'   => 'text',
				'farben'     => 'text',
				'hund'       => 'text',
			),
			self::types( $fields )
		);
		self::assertSame( 'Untertitel', $fields[0]->label );
		self::assertSame( 'hund', $fields[9]->label );
	}

	public function test_fields_only_for_posts_with_pod(): void {
		$provider = $this->provider();

		self::assertSame( array(), $provider->fields( new ObjectRef( ObjectRef::TYPE_POST, 0, 'page' ) ) );
		self::assertSame( array(), $provider->fields( new ObjectRef( 'user', 3 ) ) );
	}

	public function test_term_fields_and_values_from_taxonomy_pod(): void {
		Functions\when( 'get_term' )->alias(
			static function ( int $id ): \WP_Term {
				$term           = \Mockery::mock( \WP_Term::class );
				$term->taxonomy = 'category';
				return $term;
			}
		);
		$provider = $this->provider();
		$term     = new ObjectRef( ObjectRef::TYPE_TERM, 7 );

		self::assertSame( array( 'farbe' => 'text' ), self::types( $provider->fields( $term ) ) );
		self::assertSame( '#c00', $provider->value( $term, new Field( 'farbe', 'F', Field::TYPE_TEXT ), array() ) );
		self::assertSame( array( 'farbe' => 'text' ), self::types( $provider->fields( new ObjectRef( ObjectRef::TYPE_TERM, 0, 'category' ) ) ) );
		self::assertSame( array(), $provider->fields( new ObjectRef( ObjectRef::TYPE_TERM, 0, 'post_tag' ) ) );
	}

	public function test_values_per_type(): void {
		$provider = $this->provider();
		$value    = static fn ( string $name, string $type ): mixed => $provider->value( self::post(), new Field( $name, $name, $type ), array() );

		self::assertSame( 'Sub 10', $value( 'untertitel', Field::TYPE_TEXT ) );
		self::assertSame( 'CHF 12.50', $value( 'preis', Field::TYPE_TEXT ) );
		self::assertSame( 'Ja', $value( 'aktiv', Field::TYPE_TEXT ) );
		self::assertSame( '4. Dezember 2026', $value( 'start', Field::TYPE_TEXT ) );
		self::assertSame( 'https://example.org/', $value( 'webseite', Field::TYPE_URL ) );
		self::assertSame( 5, $value( 'bild', Field::TYPE_IMAGE ) );
		self::assertSame( 7, $value( 'galerie', Field::TYPE_IMAGE ) );
		self::assertSame( 'Rot, Blau', $value( 'farben', Field::TYPE_TEXT ) );
		self::assertNull( $value( 'hund', Field::TYPE_TEXT ) );
		self::assertNull( $value( 'dokument', Field::TYPE_IMAGE ) );
		self::assertNull( $value( 'passwort', Field::TYPE_TEXT ) );
		self::assertNull( $value( 'unbekannt', Field::TYPE_TEXT ) );
	}

	public function test_raw_values_for_comparisons(): void {
		$provider = $this->provider();
		$raw      = static fn ( string $name ): mixed => $provider->value( self::post(), new Field( $name, $name, Field::TYPE_TEXT ), array( 'raw' => true ) );

		self::assertSame( 'sub-roh', $raw( 'untertitel' ) );
		self::assertSame( '12.5', $raw( 'preis' ) );
		self::assertSame( '1', $raw( 'aktiv' ) );
		self::assertNull( $raw( 'hund' ) );
		self::assertSame( '2026-12-04', $raw( 'start' ) );
		self::assertSame( 'r, b', $raw( 'farben' ) );
	}

	public function test_relations_only_show_readable_posts(): void {
		$provider = $this->provider();

		self::assertSame( 'Beitrag 30', $provider->value( self::post(), new Field( 'verwandt', 'V', Field::TYPE_TEXT ), array() ) );
		self::assertSame( 'Beitrag 30', $provider->value( self::post(), new Field( 'verwandt', 'V', Field::TYPE_TEXT ), array( 'raw' => true ) ) );
	}

	public function test_no_value_without_object_id(): void {
		$provider = $this->provider();

		self::assertNull( $provider->value( new ObjectRef( ObjectRef::TYPE_POST, 0, 'post' ), new Field( 'untertitel', 'U', Field::TYPE_TEXT ), array() ) );
		self::assertSame( array(), $this->reads );
	}

	public function test_fields_are_loaded_once_per_post_type(): void {
		$calls   = 0;
		$gateway = new class( $calls ) extends PodsGateway {
			public function __construct( private int &$calls ) {}

			public function fields( string $pod, string $type = 'post_type' ): array {
				++$this->calls;
				return array();
			}
		};
		$provider = new PodsProvider( $gateway );
		$provider->fields( self::post() );
		$provider->fields( self::post( 11 ) );
		$provider->value( self::post(), new Field( 'x', 'x', Field::TYPE_TEXT ), array() );

		self::assertSame( 1, $calls );
	}
}
