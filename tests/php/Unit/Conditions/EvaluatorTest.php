<?php
/**
 * Tests für die Auswertung der Bedingungen.
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Conditions;

use Brain\Monkey\Actions;
use Brain\Monkey\Functions;
use Cf65\Blocks\Conditions\ConditionRegistry;
use Cf65\Blocks\Conditions\Evaluator;
use Cf65\Blocks\Dynamic\DynamicRegistry;
use Cf65\Blocks\Dynamic\Field;
use Cf65\Blocks\Dynamic\ObjectRef;
use Cf65\Blocks\Dynamic\Providers\ProviderInterface;
use Cf65\Blocks\Dynamic\Resolver;
use Cf65\Blocks\Dynamic\Sources\CurrentPostSource;
use Cf65\Blocks\Tests\Unit\TestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class EvaluatorTest extends TestCase {

	/**
	 * Feldwerte des Test-Providers.
	 *
	 * @var array<string, mixed>
	 */
	private static array $values = array();

	/**
	 * Zuletzt an den Provider übergebene Optionen.
	 *
	 * @var array<string, mixed>
	 */
	private static array $last_args = array();

	protected function setUp(): void {
		parent::setUp();
		self::$values    = array();
		self::$last_args = array();

		Functions\when( '__' )->returnArg();
		Functions\when( 'wp_json_encode' )->alias( 'json_encode' );
		Functions\when( 'wp_strip_all_tags' )->alias( 'strip_tags' );
		Functions\when( 'get_the_ID' )->justReturn( 10 );
		Functions\when( 'get_post' )->alias(
			static function ( int $id ): ?\WP_Post {
				if ( 10 !== $id && 20 !== $id ) {
					return null;
				}
				$post     = \Mockery::mock( \WP_Post::class );
				$post->ID = $id;
				return $post;
			}
		);
		Functions\when( 'current_user_can' )->justReturn( false );
		Functions\when( 'post_password_required' )->justReturn( false );
		Functions\when( 'is_post_publicly_viewable' )->alias( static fn ( \WP_Post $post ): bool => 20 !== $post->ID );
		Functions\when( 'is_user_logged_in' )->justReturn( true );
		Functions\when( 'get_current_user_id' )->justReturn( 7 );
		Functions\when( 'wp_get_current_user' )->alias(
			static function (): \WP_User {
				$user        = \Mockery::mock( \WP_User::class );
				$user->roles = array( 'author' );
				return $user;
			}
		);
		Functions\when( 'get_post_type' )->justReturn( 'post' );
		Functions\when( 'taxonomy_exists' )->alias( static fn ( string $taxonomy ): bool => 'category' === $taxonomy );
		Functions\when( 'has_term' )->alias( static fn ( array $terms ): bool => \in_array( 3, $terms, true ) );
		Functions\when( 'get_post_field' )->justReturn( '2' );
		Functions\when( 'get_page_template_slug' )->justReturn( '' );
	}

	/**
	 * Evaluator mit festem Zeitpunkt (Donnerstag, 3.12.2026, 14:30) und
	 * Test-Provider `test`.
	 *
	 * @param ConditionRegistry|null $custom Eigene Bedingungen.
	 * @param string                 $now    Zeitpunkt.
	 */
	private static function evaluator( ?ConditionRegistry $custom = null, string $now = '2026-12-03 14:30' ): Evaluator {
		$provider = new class() implements ProviderInterface {
			public function id(): string {
				return 'test';
			}

			public function label(): string {
				return 'Test';
			}

			public function is_available(): bool {
				return true;
			}

			public function fields( ObjectRef $ref ): array {
				return array(
					new Field( 'zahl', 'Zahl', Field::TYPE_TEXT ),
					new Field( 'text', 'Text', Field::TYPE_TEXT ),
					new Field( 'flag', 'Flag', Field::TYPE_TEXT ),
					new Field( 'leer', 'Leer', Field::TYPE_TEXT ),
				);
			}

			public function value( ObjectRef $ref, Field $field, array $args ): mixed {
				EvaluatorTest::remember_args( $args );
				return EvaluatorTest::value_of( $field->name );
			}
		};
		$resolver = new Resolver( new DynamicRegistry( array( new CurrentPostSource() ), array( $provider ) ) );
		$time     = new \DateTimeImmutable( $now, new \DateTimeZone( 'Europe/Zurich' ) );
		return new Evaluator( $resolver, $custom ?? new ConditionRegistry(), static fn (): \DateTimeImmutable => $time );
	}

	/**
	 * Wert des Test-Providers.
	 *
	 * @param string $name Feld.
	 */
	public static function value_of( string $name ): mixed {
		return self::$values[ $name ] ?? null;
	}

	/**
	 * Merkt sich die Optionen der Bindung.
	 *
	 * @param array<string, mixed> $args Optionen.
	 */
	public static function remember_args( array $args ): void {
		self::$last_args = $args;
	}

	/**
	 * @param array<string, mixed> ...$rules Regeln.
	 * @return array<string, mixed>
	 */
	private static function show_if( array ...$rules ): array {
		return array(
			'mode'     => 'show',
			'relation' => 'all',
			'rules'    => $rules,
		);
	}

	/**
	 * @param string $operator Operator.
	 * @param string $field    Feld.
	 * @param string $value    Vergleichswert.
	 * @return array<string, mixed>
	 */
	private static function field( string $operator, string $field = 'zahl', string $value = '' ): array {
		return array(
			'type'     => 'field',
			'field'    => array(
				'source'   => 'current-post',
				'provider' => 'test',
				'field'    => $field,
			),
			'operator' => $operator,
			'value'    => $value,
		);
	}

	public function test_without_conditions_block_is_visible(): void {
		self::assertTrue( self::evaluator()->visible( null, array() ) );
		self::assertTrue( self::evaluator()->visible( array( 'rules' => array() ), array() ) );
	}

	public function test_mode_and_relation(): void {
		$in  = array(
			'type'  => 'login',
			'state' => 'in',
		);
		$out = array(
			'type'  => 'login',
			'state' => 'out',
		);

		$evaluator = self::evaluator();
		self::assertTrue( $evaluator->visible( self::show_if( $in ), array() ) );
		self::assertFalse( $evaluator->visible( self::show_if( $out ), array() ) );
		self::assertFalse( $evaluator->visible( self::show_if( $in, $out ), array() ), 'UND' );
		self::assertTrue( $evaluator->visible( array( 'relation' => 'any' ) + self::show_if( $in, $out ), array() ), 'ODER' );
		self::assertFalse( $evaluator->visible( array( 'mode' => 'hide' ) + self::show_if( $in ), array() ), 'Ausblenden wenn' );
		self::assertTrue( $evaluator->visible( array( 'mode' => 'hide' ) + self::show_if( $out ), array() ) );
	}

	public function test_unknown_or_dropped_rules_hide_the_block_in_any_mode(): void {
		$evaluator = self::evaluator();
		$unknown   = array( 'type' => 'wooInCart' );
		$broken    = array(
			'type'  => 'role',
			'roles' => 'administrator',
		);

		self::assertFalse( $evaluator->visible( self::show_if( $unknown ), array() ) );
		self::assertFalse( $evaluator->visible( array( 'mode' => 'hide' ) + self::show_if( $unknown ), array() ) );
		self::assertFalse( $evaluator->visible( array( 'mode' => 'hide' ) + self::show_if( $broken ), array() ), 'verworfene Regel gibt den Block nicht frei' );
	}

	/**
	 * Regeln mit erwartetem Ergebnis (Benutzer 7, Rolle author, Beitrag 10,
	 * Donnerstag 3.12.2026 14:30).
	 *
	 * @return array<string, array{0: array<string, mixed>, 1: bool}>
	 */
	public static function rules(): array {
		return array(
			'Rolle passt'          => array(
				array(
					'type'  => 'role',
					'roles' => array( 'editor', 'author' ),
				),
				true,
			),
			'Rolle passt nicht'    => array(
				array(
					'type'  => 'role',
					'roles' => array( 'administrator' ),
				),
				false,
			),
			'Benutzer'             => array(
				array(
					'type'  => 'user',
					'users' => array( 7 ),
				),
				true,
			),
			'anderer Benutzer'     => array(
				array(
					'type'  => 'user',
					'users' => array( 8 ),
				),
				false,
			),
			'im Zeitraum'          => array(
				array(
					'type' => 'date',
					'from' => '2026-12-01T00:00',
					'to'   => '2026-12-24T00:00',
				),
				true,
			),
			'vor dem Start'        => array(
				array(
					'type' => 'date',
					'from' => '2026-12-03T14:31',
				),
				false,
			),
			'Ende exklusiv'        => array(
				array(
					'type' => 'date',
					'to'   => '2026-12-03T14:30',
				),
				false,
			),
			'Donnerstag'           => array(
				array(
					'type' => 'weekday',
					'days' => array( 4 ),
				),
				true,
			),
			'Wochenende'           => array(
				array(
					'type' => 'weekday',
					'days' => array( 6, 7 ),
				),
				false,
			),
			'Bürozeit'             => array(
				array(
					'type' => 'time',
					'from' => '08:00',
					'to'   => '17:00',
				),
				true,
			),
			'Nachtfenster'         => array(
				array(
					'type' => 'time',
					'from' => '22:00',
					'to'   => '06:00',
				),
				false,
			),
			'Post-Typ'             => array(
				array(
					'type'      => 'postType',
					'postTypes' => array( 'post' ),
				),
				true,
			),
			'Post-ID'              => array(
				array(
					'type' => 'postId',
					'ids'  => array( 11 ),
				),
				false,
			),
			'Begriff'              => array(
				array(
					'type'     => 'term',
					'taxonomy' => 'category',
					'terms'    => array( 3 ),
				),
				true,
			),
			'unbekannte Taxonomie' => array(
				array(
					'type'     => 'term',
					'taxonomy' => 'genre',
					'terms'    => array( 3 ),
				),
				false,
			),
			'Autor'                => array(
				array(
					'type'    => 'author',
					'authors' => array( 2 ),
				),
				true,
			),
			'Standard-Template'    => array(
				array(
					'type'      => 'template',
					'templates' => array( 'default' ),
				),
				true,
			),
		);
	}

	/**
	 * @param array<string, mixed> $rule     Regel.
	 * @param bool                 $expected Erwartet.
	 */
	#[DataProvider( 'rules' )]
	public function test_rule( array $rule, bool $expected ): void {
		self::assertSame( $expected, self::evaluator()->rule( $rule, array() ) );
	}

	public function test_night_window_spans_midnight(): void {
		$rule = array(
			'type' => 'time',
			'from' => '22:00',
			'to'   => '06:00',
		);
		self::assertTrue( self::evaluator( null, '2026-12-03 23:15' )->rule( $rule, array() ) );
		self::assertTrue( self::evaluator( null, '2026-12-03 05:59' )->rule( $rule, array() ) );
		self::assertFalse( self::evaluator( null, '2026-12-03 06:00' )->rule( $rule, array() ) );
	}

	public function test_logged_out_user_has_no_role(): void {
		Functions\when( 'is_user_logged_in' )->justReturn( false );
		$rule = array(
			'type'  => 'role',
			'roles' => array( 'author' ),
		);
		self::assertFalse( self::evaluator()->rule( $rule, array() ) );
	}

	public function test_post_rules_use_loop_context_and_need_a_post(): void {
		$rule = array(
			'type' => 'postId',
			'ids'  => array( 42 ),
		);
		self::assertTrue( self::evaluator()->rule( $rule, array( 'postId' => 42 ) ) );

		Functions\when( 'get_the_ID' )->justReturn( false );
		self::assertFalse( self::evaluator()->rule( $rule, array() ) );
	}

	/**
	 * Feldvergleiche.
	 *
	 * @return array<string, array{0: mixed, 1: string, 2: string, 3: bool}>
	 */
	public static function comparisons(): array {
		return array(
			'leer: null'          => array( null, 'empty', '', true ),
			'leer: Leerzeichen'   => array( '  ', 'empty', '', true ),
			'nicht leer'          => array( 'x', 'notEmpty', '', true ),
			'= Zahl'              => array( '10', 'eq', '10.0', true ),
			'= Dezimalkomma'      => array( '2,5', 'eq', '2.5', true ),
			'= Text'              => array( 'Bern', 'eq', 'Bern', true ),
			'= Gross/klein'       => array( 'Bern', 'eq', 'bern', false ),
			'≠'                   => array( 'Bern', 'neq', 'Zürich', true ),
			'≠ leer'              => array( null, 'neq', 'x', true ),
			'enthält'             => array( 'Grüezi Welt', 'contains', 'WELT', true ),
			'enthält nicht'       => array( 'Grüezi', 'contains', 'Welt', false ),
			'enthält leeren Wert' => array( 'x', 'contains', '', false ),
			'> numerisch'         => array( '100', 'gt', '20', true ),
			'< numerisch'         => array( '100', 'lt', '20', false ),
			'> Datum Ymd'         => array( '20261224', 'gt', '20261203', true ),
			'< leerer Wert'       => array( null, 'lt', '5', false ),
			'wahr 1'              => array( '1', 'true', '', true ),
			'wahr 0'              => array( '0', 'true', '', false ),
			'falsch Nein'         => array( 'Nein', 'false', '', true ),
			'falsch leer'         => array( null, 'false', '', true ),
			'Zahl vom Provider'   => array( 42, 'eq', '42', true ),
		);
	}

	/**
	 * @param mixed  $value    Feldwert.
	 * @param string $operator Operator.
	 * @param string $expected Vergleichswert.
	 * @param bool   $result   Erwartet.
	 */
	#[DataProvider( 'comparisons' )]
	public function test_field_comparison( mixed $value, string $operator, string $expected, bool $result ): void {
		self::$values['zahl'] = $value;
		self::assertSame( $result, self::evaluator()->rule( self::field( $operator, 'zahl', $expected ), array() ) );
	}

	public function test_field_asks_provider_for_raw_value(): void {
		self::$values['flag'] = '1';
		self::evaluator()->rule( self::field( 'true', 'flag' ), array() );

		self::assertSame( array( 'raw' => true ), self::$last_args );
	}

	public function test_field_of_unreadable_post_counts_as_empty(): void {
		self::$values['text'] = 'geheim';
		$evaluator            = self::evaluator();

		self::assertTrue( $evaluator->rule( self::field( 'empty', 'text' ), array( 'postId' => 20 ) ), 'privater Beitrag: Wert nicht lesbar' );
		self::assertFalse( $evaluator->rule( self::field( 'eq', 'text', 'geheim' ), array( 'postId' => 20 ) ) );
		self::assertTrue( $evaluator->rule( self::field( 'eq', 'text', 'geheim' ), array( 'postId' => 10 ) ) );
	}

	public function test_unknown_field_counts_as_empty(): void {
		self::assertTrue( self::evaluator()->rule( self::field( 'empty', 'gibtsnicht' ), array() ) );
	}

	public function test_custom_conditions(): void {
		Actions\expectDone( 'cf65_blocks/conditions/register' )->once()->whenHappen(
			static function ( ConditionRegistry $registry ): void {
				$registry->register( 'theme/ja', 'Ja', static fn (): bool => true );
				$registry->register( 'theme/kontext', 'Kontext', static fn ( array $context ): bool => 10 === $context['postId'] );
				$registry->register( 'theme/fehler', 'Fehler', static fn (): bool => throw new \RuntimeException( 'kaputt' ) );
				$registry->register( 'Ungültig', 'x', static fn (): bool => true );
			}
		);
		$registry  = new ConditionRegistry();
		$evaluator = self::evaluator( $registry );

		self::assertTrue(
			$evaluator->rule(
				array(
					'type' => 'custom',
					'id'   => 'theme/ja',
				),
				array()
			)
		);
		self::assertTrue(
			$evaluator->rule(
				array(
					'type' => 'custom',
					'id'   => 'theme/kontext',
				),
				array()
			),
			'postId aus dem aktuellen Beitrag'
		);
		self::assertNull(
			$evaluator->rule(
				array(
					'type' => 'custom',
					'id'   => 'theme/fehler',
				),
				array()
			),
			'Fehler → nicht auswertbar'
		);
		self::assertNull(
			$evaluator->rule(
				array(
					'type' => 'custom',
					'id'   => 'theme/fehlt',
				),
				array()
			)
		);
		self::assertFalse(
			$evaluator->visible(
				array( 'mode' => 'hide' ) + self::show_if(
					array(
						'type' => 'custom',
						'id'   => 'theme/fehlt',
					)
				),
				array()
			),
			'nicht registriert → ausgeblendet, auch bei „Ausblenden wenn“'
		);
		self::assertSame(
			array(
				array(
					'value' => 'theme/ja',
					'label' => 'Ja',
				),
				array(
					'value' => 'theme/kontext',
					'label' => 'Kontext',
				),
				array(
					'value' => 'theme/fehler',
					'label' => 'Fehler',
				),
			),
			$registry->options()
		);
	}
}
