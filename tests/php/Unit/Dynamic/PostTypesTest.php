<?php
/**
 * Tests für Post-Typen im Template-Editor (Feldliste von „Aktueller Beitrag“).
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Dynamic;

use Brain\Monkey\Functions;
use Cf65\Blocks\Dynamic\Field;
use Cf65\Blocks\Dynamic\ObjectRef;
use Cf65\Blocks\Dynamic\Providers\AcfProvider;
use Cf65\Blocks\Dynamic\Providers\PostTypes;
use Cf65\Blocks\Dynamic\Sources\CurrentPostSource;
use Cf65\Blocks\Tests\Unit\TestCase;
use PHPUnit\Framework\Attributes\DataProvider;

final class PostTypesTest extends TestCase {

	protected function setUp(): void {
		parent::setUp();
		Functions\when( '__' )->returnArg();
		Functions\when( 'get_post_types' )->justReturn(
			array(
				'post'         => 'post',
				'page'         => 'page',
				'attachment'   => 'attachment',
				'projekt'      => 'projekt',
				'projekt-alt'  => 'projekt-alt',
				'intern'       => 'intern',
			)
		);
		Functions\when( 'is_post_type_viewable' )->alias( static fn ( string $type ): bool => 'intern' !== $type );
	}

	/**
	 * @return iterable<string, array{string, string}>
	 */
	public static function templates(): iterable {
		yield 'single' => array( 'single', 'post' );
		yield 'page' => array( 'page', 'page' );
		yield 'page-slug' => array( 'page-kontakt', 'page' );
		yield 'single-typ' => array( 'single-projekt', 'projekt' );
		yield 'single-typ-slug' => array( 'single-projekt-mein-projekt', 'projekt' );
		yield 'längster Typ gewinnt' => array( 'single-projekt-alt', 'projekt-alt' );
		yield 'archive-typ' => array( 'archive-projekt', 'projekt' );
		yield 'archive mit Slug gilt nicht' => array( 'archive-projekt-x', '' );
		yield 'unbekannter Typ' => array( 'single-gibtsnicht', '' );
		yield 'index' => array( 'index', '' );
		yield 'category' => array( 'category', '' );
		yield 'leer' => array( '', '' );
	}

	#[DataProvider( 'templates' )]
	public function test_post_type_from_template( string $template, string $expected ): void {
		self::assertSame( $expected, PostTypes::from_template( $template ) );
	}

	public function test_all_public_types_without_known_type(): void {
		self::assertSame( array( 'post', 'page', 'projekt', 'projekt-alt' ), PostTypes::all( new ObjectRef( ObjectRef::TYPE_POST, 0 ) ) );
		self::assertSame( array( 'page' ), PostTypes::all( new ObjectRef( ObjectRef::TYPE_POST, 0, 'page' ) ) );
		self::assertSame( array(), PostTypes::all( new ObjectRef( ObjectRef::TYPE_TERM, 0 ) ) );
	}

	public function test_current_post_picker_uses_template(): void {
		$source = new CurrentPostSource();

		self::assertSame( 'projekt', $source->picker_ref( 'wp_template', 'single-projekt' )->subtype );
		self::assertSame( '', $source->picker_ref( 'wp_template', 'index' )->subtype );
		self::assertSame( 'post', $source->picker_ref( '', 'single' )->subtype );
		// Im Query Loop eines Templates gilt der Typ des Loops.
		self::assertSame( 'page', $source->picker_ref( 'page', 'single-projekt' )->subtype );
	}

	public function test_acf_lists_groups_of_all_post_types_once(): void {
		$filters = array();
		Functions\when( 'acf_get_field_groups' )->alias(
			static function ( array $filter ) use ( &$filters ): array {
				$filters[] = $filter;
				// Gruppe A gilt für Beiträge und Seiten, B nur für Projekte.
				return match ( $filter['post_type'] ?? '' ) {
					'post', 'page' => array(
						array(
							'key'   => 'group_a',
							'title' => 'A',
						),
					),
					'projekt'      => array(
						array(
							'key'   => 'group_b',
							'title' => 'B',
						),
					),
					default        => array(),
				};
			}
		);
		Functions\when( 'acf_get_fields' )->alias(
			static fn ( array $group ): array => array(
				array(
					'name'  => 'feld_' . \strtolower( $group['title'] ),
					'label' => 'Feld',
					'type'  => 'text',
				),
			)
		);

		$names = \array_map(
			static fn ( Field $field ): string => $field->name,
			( new AcfProvider() )->fields( new ObjectRef( ObjectRef::TYPE_POST, 0 ) )
		);

		self::assertSame( array( 'feld_a', 'feld_b' ), $names );
		self::assertSame( array( 'post', 'page', 'projekt', 'projekt-alt' ), \array_column( $filters, 'post_type' ) );
	}
}
