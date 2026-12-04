<?php
/**
 * Tests für die Quelle „Archiv-Begriff“ und Begriff-Felder der Provider.
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Dynamic;

use Brain\Monkey\Functions;
use Cf65\Blocks\Dynamic\Binding;
use Cf65\Blocks\Dynamic\DynamicRegistry;
use Cf65\Blocks\Dynamic\Field;
use Cf65\Blocks\Dynamic\ObjectPolicy;
use Cf65\Blocks\Dynamic\ObjectRef;
use Cf65\Blocks\Dynamic\Providers\AcfProvider;
use Cf65\Blocks\Dynamic\Providers\CoreProvider;
use Cf65\Blocks\Dynamic\Providers\PostMetaProvider;
use Cf65\Blocks\Dynamic\Resolver;
use Cf65\Blocks\Dynamic\Sources\CurrentPostSource;
use Cf65\Blocks\Dynamic\Sources\CurrentTermSource;
use Cf65\Blocks\Tests\Unit\TestCase;

final class TermSourceTest extends TestCase {

	protected function setUp(): void {
		parent::setUp();
		Functions\when( '__' )->returnArg();
		Functions\when( 'apply_filters' )->returnArg( 2 );

		// Begriff 7: Kategorie „News“; 8: in nicht öffentlicher Taxonomie.
		Functions\when( 'get_term' )->alias(
			static function ( int $id ): ?\WP_Term {
				if ( ! \in_array( $id, array( 7, 8 ), true ) ) {
					return null;
				}
				$term              = \Mockery::mock( \WP_Term::class );
				$term->term_id     = $id;
				$term->taxonomy    = 7 === $id ? 'category' : 'intern';
				$term->name        = 'News';
				$term->description = 'Alles Neue';
				$term->count       = 12;
				return $term;
			}
		);
		Functions\when( 'is_taxonomy_viewable' )->alias( static fn ( string $taxonomy ): bool => 'intern' !== $taxonomy );
		Functions\when( 'get_taxonomies' )->justReturn(
			array(
				'category'    => 'category',
				'post_tag'    => 'post_tag',
				'post_format' => 'post_format',
			)
		);
		Functions\when( 'current_user_can' )->justReturn( false );
	}

	private static function term( int $id = 7 ): ObjectRef {
		return new ObjectRef( ObjectRef::TYPE_TERM, $id, 7 === $id ? 'category' : 'intern' );
	}

	private static function binding(): Binding {
		$binding = Binding::from_array(
			array(
				'source'   => CurrentTermSource::ID,
				'provider' => 'core',
				'field'    => 'name',
			)
		);
		self::assertNotNull( $binding );
		return $binding;
	}

	public function test_source_resolves_queried_term_on_archives_only(): void {
		$source = new CurrentTermSource();
		$term   = \Mockery::mock( \WP_Term::class );

		$term->term_id  = 7;
		$term->taxonomy = 'category';
		Functions\when( 'get_queried_object' )->justReturn( $term );
		Functions\when( 'is_tag' )->justReturn( false );
		Functions\when( 'is_tax' )->justReturn( false );

		Functions\when( 'is_category' )->justReturn( true );
		$ref = $source->resolve( self::binding(), array( 'postId' => 3 ) );
		self::assertNotNull( $ref );
		self::assertSame( 'term:7:category', $ref->key() );

		Functions\when( 'is_category' )->justReturn( false );
		self::assertNull( $source->resolve( self::binding(), array() ) );
	}

	public function test_source_is_offered_only_in_templates(): void {
		$source = new CurrentTermSource();

		self::assertNotNull( $source->picker_ref( 'wp_template' ) );
		self::assertNotNull( $source->picker_ref( '' ) );
		self::assertNull( $source->picker_ref( 'post' ) );
	}

	public function test_policy_requires_viewable_taxonomy(): void {
		$policy = new ObjectPolicy();

		self::assertTrue( $policy->can_read( self::term() ) );
		self::assertFalse( $policy->can_read( self::term( 8 ) ) );
		self::assertFalse( $policy->can_read( new ObjectRef( ObjectRef::TYPE_TERM, 99 ) ) );

		Functions\when( 'current_user_can' )->justReturn( true );
		self::assertTrue( $policy->can_read( self::term( 8 ) ) );
	}

	public function test_core_term_fields(): void {
		Functions\when( 'get_term_link' )->justReturn( '/category/news/' );
		$provider = new CoreProvider();
		$value    = static fn ( string $name ): mixed => $provider->value( self::term(), new Field( $name, $name, Field::TYPE_TEXT ), array() );

		self::assertSame( array( 'name', 'description', 'link', 'count' ), \array_map( static fn ( Field $f ): string => $f->name, $provider->fields( self::term() ) ) );
		self::assertSame( 'News', $value( 'name' ) );
		self::assertSame( 'Alles Neue', $value( 'description' ) );
		self::assertSame( '/category/news/', $value( 'link' ) );
		self::assertSame( '12', $value( 'count' ) );
		self::assertNull( $value( 'title' ) );
	}

	public function test_term_meta(): void {
		Functions\when( 'is_protected_meta' )->alias( static fn ( string $key ): bool => \str_starts_with( $key, '_' ) );
		Functions\when( 'get_registered_meta_keys' )->alias(
			static fn ( string $type, string $subtype = '' ): array => 'term' === $type && 'category' === $subtype
				? array(
					'farbe'   => array(
						'type'         => 'string',
						'single'       => true,
						'show_in_rest' => true,
					),
					'_intern' => array(
						'type'         => 'string',
						'single'       => true,
						'show_in_rest' => true,
					),
				)
				: array()
		);
		Functions\when( 'get_metadata' )->alias( static fn ( string $type, int $id, string $key ): string => $type . ':' . $id . ':' . $key );
		$provider = new PostMetaProvider();

		self::assertSame( array( 'farbe' ), \array_map( static fn ( Field $f ): string => $f->name, $provider->fields( self::term() ) ) );
		self::assertSame( 'term:7:farbe', $provider->value( self::term(), new Field( 'farbe', 'F', Field::TYPE_TEXT ), array() ) );
	}

	public function test_acf_term_fields_use_taxonomy_groups_and_term_selector(): void {
		$filters = array();
		Functions\when( 'acf_get_field_groups' )->alias(
			static function ( array $filter ) use ( &$filters ): array {
				$filters[] = $filter;
				return array( array( 'title' => 'Kategorie' ) );
			}
		);
		Functions\when( 'acf_get_fields' )->justReturn(
			array(
				array(
					'name'  => 'farbe',
					'label' => 'Farbe',
					'type'  => 'color_picker',
				),
			)
		);
		Functions\when( 'get_field' )->alias( static fn ( string $name, int|string $selector ): string => $name . '@' . $selector );
		$provider = new AcfProvider();

		self::assertSame( 'Kategorie: Farbe', $provider->fields( self::term() )[0]->label );
		self::assertSame( 'farbe@term_7', $provider->value( self::term(), new Field( 'farbe', 'F', Field::TYPE_TEXT ), array() ) );
		self::assertSame( array( array( 'taxonomy' => 'category' ) ), $filters );

		// Template-Editor: alle öffentlichen Taxonomien (ohne Beitragsformate).
		$provider->fields( new ObjectRef( ObjectRef::TYPE_TERM, 0 ) );
		self::assertSame( array( array( 'taxonomy' => 'category' ), array( 'taxonomy' => 'category' ), array( 'taxonomy' => 'post_tag' ) ), $filters );
	}

	public function test_picker_groups_per_source(): void {
		$resolver = new Resolver(
			new DynamicRegistry(
				array( new CurrentPostSource(), new CurrentTermSource() ),
				array( new CoreProvider() )
			)
		);

		$template = $resolver->picker( 'wp_template', 'link' );
		self::assertSame( array( 'current-post', 'current-term' ), \array_column( $template, 'source' ) );
		self::assertSame( 'Archiv-Begriff', $template[1]['sourceLabel'] );
		self::assertSame( array( 'link' ), \array_column( $template[1]['fields'], 'name' ) );

		self::assertSame( array( 'current-post' ), \array_column( $resolver->picker( 'post', 'link' ), 'source' ) );
	}
}
