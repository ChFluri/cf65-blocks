<?php
/**
 * Tests für das Schema der Bedingungen.
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Conditions;

use Brain\Monkey\Functions;
use Cf65\Blocks\Conditions\Rules;
use Cf65\Blocks\Tests\Unit\TestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class RulesTest extends TestCase {

	protected function setUp(): void {
		parent::setUp();
		Functions\when( 'wp_json_encode' )->alias( 'json_encode' );
	}

	/**
	 * Gültige Regeln (bereits in kanonischer Form).
	 *
	 * @return array<string, array{0: array<string, mixed>}>
	 */
	public static function valid_rules(): array {
		return array(
			'login'           => array(
				array(
					'type'  => 'login',
					'state' => 'out',
				),
			),
			'role'            => array(
				array(
					'type'  => 'role',
					'roles' => array( 'editor', 'shop_manager' ),
				),
			),
			'user'            => array(
				array(
					'type'  => 'user',
					'users' => array( 3, 7 ),
				),
			),
			'date'            => array(
				array(
					'type' => 'date',
					'from' => '2026-12-01T08:00',
					'to'   => '2026-12-24T18:00',
				),
			),
			'date bis'        => array(
				array(
					'type' => 'date',
					'to'   => '2027-01-01T00:00',
				),
			),
			'weekday'         => array(
				array(
					'type' => 'weekday',
					'days' => array( 1, 5, 7 ),
				),
			),
			'time'            => array(
				array(
					'type' => 'time',
					'from' => '22:00',
					'to'   => '06:00',
				),
			),
			'postType'        => array(
				array(
					'type'      => 'postType',
					'postTypes' => array( 'post', 'event' ),
				),
			),
			'postId'          => array(
				array(
					'type' => 'postId',
					'ids'  => array( 42 ),
				),
			),
			'term'            => array(
				array(
					'type'     => 'term',
					'taxonomy' => 'category',
					'terms'    => array( 1, 9 ),
				),
			),
			'author'          => array(
				array(
					'type'    => 'author',
					'authors' => array( 2 ),
				),
			),
			'template'        => array(
				array(
					'type'      => 'template',
					'templates' => array( 'default', 'templates/full-width.php', 'page-no-title' ),
				),
			),
			'field'           => array(
				array(
					'type'     => 'field',
					'field'    => array(
						'source'   => 'current-post',
						'provider' => 'acf',
						'field'    => 'cf65_zahl',
					),
					'operator' => 'gt',
					'value'    => '10',
				),
			),
			'field ohne Wert' => array(
				array(
					'type'     => 'field',
					'field'    => array(
						'source'   => 'current-post',
						'provider' => 'meta',
						'field'    => 'cf65_untertitel',
					),
					'operator' => 'notEmpty',
				),
			),
			'custom'          => array(
				array(
					'type' => 'custom',
					'id'   => 'theme/mitglied',
				),
			),
		);
	}

	/**
	 * @param array<string, mixed> $rule Regel.
	 */
	#[DataProvider( 'valid_rules' )]
	public function test_valid_rules_stay_identical( array $rule ): void {
		self::assertSame( $rule, Rules::rule( $rule ) );
	}

	/**
	 * Ungültige Regeln.
	 *
	 * @return array<string, array{0: mixed}>
	 */
	public static function invalid_rules(): array {
		return array(
			'kein Objekt'            => array( 'login' ),
			'Login-Zustand'          => array(
				array(
					'type'  => 'login',
					'state' => 'maybe',
				),
			),
			'Rollen leer'            => array(
				array(
					'type'  => 'role',
					'roles' => array(),
				),
			),
			'Rolle mit HTML'         => array(
				array(
					'type'  => 'role',
					'roles' => array( '<b>admin</b>' ),
				),
			),
			'User als String'        => array(
				array(
					'type'  => 'user',
					'users' => array( '1' ),
				),
			),
			'Datum ungültig'         => array(
				array(
					'type' => 'date',
					'from' => '2026-02-30T10:00',
				),
			),
			'Datum verkehrt'         => array(
				array(
					'type' => 'date',
					'from' => '2026-12-24T10:00',
					'to'   => '2026-12-01T10:00',
				),
			),
			'Wochentag 8'            => array(
				array(
					'type' => 'weekday',
					'days' => array( 8 ),
				),
			),
			'Zeit 24:00'             => array(
				array(
					'type' => 'time',
					'from' => '08:00',
					'to'   => '24:00',
				),
			),
			'Zeit gleich'            => array(
				array(
					'type' => 'time',
					'from' => '08:00',
					'to'   => '08:00',
				),
			),
			'Taxonomie fehlt'        => array(
				array(
					'type'  => 'term',
					'terms' => array( 1 ),
				),
			),
			'Template mit ..'        => array(
				array(
					'type'      => 'template',
					'templates' => array( '../../wp-config.php' ),
				),
			),
			'Feld ohne Bindung'      => array(
				array(
					'type'     => 'field',
					'operator' => 'empty',
				),
			),
			'Operator unbekannt'     => array(
				array(
					'type'     => 'field',
					'field'    => array(
						'source'   => 'current-post',
						'provider' => 'acf',
						'field'    => 'x',
					),
					'operator' => 'regex',
				),
			),
			'Wert zu lang'           => array(
				array(
					'type'     => 'field',
					'field'    => array(
						'source'   => 'current-post',
						'provider' => 'acf',
						'field'    => 'x',
					),
					'operator' => 'eq',
					'value'    => \str_repeat( 'a', 201 ),
				),
			),
			'Wert mit Steuerzeichen' => array(
				array(
					'type'     => 'field',
					'field'    => array(
						'source'   => 'current-post',
						'provider' => 'acf',
						'field'    => 'x',
					),
					'operator' => 'eq',
					'value'    => "a\x00b",
				),
			),
			'Custom-ID'              => array(
				array(
					'type' => 'custom',
					'id'   => 'Theme Mitglied',
				),
			),
		);
	}

	/**
	 * @param mixed $rule Regel.
	 */
	#[DataProvider( 'invalid_rules' )]
	public function test_invalid_rules_are_rejected( mixed $rule ): void {
		self::assertNull( Rules::rule( $rule ) );
	}

	public function test_rules_are_normalised(): void {
		self::assertSame(
			array(
				'type' => 'weekday',
				'days' => array( 1, 3 ),
			),
			Rules::rule(
				array(
					'days' => array( 3, 1, 3, 9, '2' ),
					'type' => 'weekday',
				)
			),
			'sortiert, eindeutig, nur gültige Tage, kanonische Schlüsselreihenfolge'
		);
		self::assertSame(
			array(
				'type'     => 'field',
				'field'    => array(
					'source'   => 'current-post',
					'provider' => 'acf',
					'field'    => 'x',
				),
				'operator' => 'eq',
				'value'    => '5',
			),
			Rules::rule(
				array(
					'type'     => 'field',
					'field'    => array(
						'field'    => 'x',
						'provider' => 'acf',
						'source'   => 'current-post',
					),
					'operator' => 'eq',
					'value'    => 5,
				)
			),
			'Zahl als Text, Bindung normalisiert'
		);
		self::assertSame(
			array(
				'type'     => 'field',
				'field'    => array(
					'source'   => 'current-post',
					'provider' => 'acf',
					'field'    => 'x',
				),
				'operator' => 'empty',
			),
			Rules::rule(
				array(
					'type'     => 'field',
					'field'    => array(
						'source'   => 'current-post',
						'provider' => 'acf',
						'field'    => 'x',
					),
					'operator' => 'empty',
					'value'    => 'ignoriert',
				)
			),
			'Wert nur bei Operatoren mit Vergleichswert'
		);
	}

	public function test_sanitize_defaults_and_drops_invalid_rules(): void {
		self::assertSame(
			array(
				'mode'     => 'show',
				'relation' => 'all',
				'rules'    => array(
					array(
						'type'  => 'login',
						'state' => 'in',
					),
					array( 'type' => 'wooInCart' ),
				),
			),
			Rules::sanitize(
				array(
					'mode'     => 'sometimes',
					'relation' => 'xor',
					'rules'    => array(
						array(
							'type'  => 'login',
							'state' => 'in',
						),
						array(
							'type'  => 'role',
							'roles' => 'admin',
						),
						array(
							'type'    => 'wooInCart',
							'product' => 12,
						),
						array( 'type' => '<script>' ),
					),
				)
			)
		);
	}

	public function test_sanitize_removes_empty_or_broken_conditions(): void {
		self::assertNull( Rules::sanitize( null ) );
		self::assertNull( Rules::sanitize( 'x' ) );
		self::assertNull( Rules::sanitize( array() ) );
		self::assertNull( Rules::sanitize( array( 'mode' => 'hide' ) ) );
		self::assertNull(
			Rules::sanitize(
				array(
					'rules' => array(
						'a' => array(
							'type'  => 'login',
							'state' => 'in',
						),
					),
				)
			)
		);
	}

	public function test_rules_are_limited(): void {
		$rules = \array_fill(
			0,
			30,
			array(
				'type'  => 'login',
				'state' => 'in',
			)
		);
		$clean = Rules::sanitize( array( 'rules' => $rules ) );

		self::assertNotNull( $clean );
		self::assertCount( Rules::MAX_RULES, $clean['rules'] );
		self::assertSame( Rules::MAX_RULES, Rules::count_raw( array( 'rules' => $rules ) ) );

		$users = Rules::rule(
			array(
				'type'  => 'user',
				'users' => \range( 1, 500 ),
			)
		);
		self::assertNotNull( $users );
		self::assertCount( Rules::MAX_ITEMS, (array) $users['users'] );
	}
}
