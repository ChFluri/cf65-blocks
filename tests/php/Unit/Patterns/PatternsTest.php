<?php
/**
 * Tests für die Block-Patterns.
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Tests\Unit\Patterns;

use Brain\Monkey\Filters;
use Brain\Monkey\Functions;
use Cf65\Blocks\Patterns\Patterns;
use Cf65\Blocks\Tests\Unit\TestCase;

final class PatternsTest extends TestCase {

	private const DIR = __DIR__ . '/../../../../patterns';

	protected function setUp(): void {
		parent::setUp();
		Functions\when( '__' )->returnArg();
		Functions\when( 'get_locale' )->justReturn( 'de_CH' );
	}

	public function test_every_definition_has_a_file_and_vice_versa(): void {
		$files = \array_map(
			static fn ( string $file ): string => \basename( $file, '.html' ),
			(array) \glob( self::DIR . '/*.html' )
		);
		$slugs = \array_keys( Patterns::definitions() );
		\sort( $files );
		\sort( $slugs );

		self::assertSame( $slugs, $files );
		self::assertCount( 13, $slugs );
	}

	public function test_registers_category_and_all_patterns(): void {
		$patterns = array();
		Functions\expect( 'register_block_pattern_category' )->once()->with( Patterns::CATEGORY, \Mockery::type( 'array' ) );
		Functions\when( 'register_block_pattern' )->alias(
			static function ( string $name, array $args ) use ( &$patterns ): bool {
				$patterns[ $name ] = $args;
				return true;
			}
		);

		( new Patterns( self::DIR ) )->register();

		self::assertCount( 13, $patterns );
		$hero = $patterns['cf65-blocks/hero'];
		self::assertSame( array( Patterns::CATEGORY ), $hero['categories'] );
		self::assertStringStartsWith( '<!-- wp:cf65/hero ', $hero['content'] );
		self::assertNotSame( '', $hero['title'] );
		foreach ( $patterns as $name => $args ) {
			// Nur cf65-Blöcke.
			\preg_match_all( '/<!-- wp:([a-z0-9-]+\/[a-z0-9-]+)/', $args['content'], $matches );
			self::assertSame( array( 'cf65' ), \array_values( \array_unique( \array_map( static fn ( string $name ): string => \strtok( $name, '/' ), $matches[1] ) ) ) );
			if ( 'cf65-blocks/all-blocks' !== $name ) {
				self::assertStringNotContainsString( '<img', $args['content'] );
			}
		}
	}

	public function test_example_images_use_given_address_and_exist(): void {
		$content = (string) ( new Patterns( self::DIR, 'https://example.org/bilder/' ) )->content( 'all-blocks' );

		self::assertStringNotContainsString( Patterns::ASSETS, $content );
		self::assertGreaterThan( 0, \preg_match_all( '#https://example\.org/bilder/([a-z]+\.svg)#', $content, $matches ) );
		foreach ( \array_unique( $matches[1] ) as $file ) {
			self::assertFileExists( self::DIR . '/../assets/example/' . $file );
		}
	}

	public function test_filter_limits_patterns_and_skips_category_when_empty(): void {
		Filters\expectApplied( 'cf65_blocks/patterns' )->andReturn( array() );
		Functions\expect( 'register_block_pattern_category' )->never();
		Functions\expect( 'register_block_pattern' )->never();

		( new Patterns( self::DIR ) )->register();
	}

	public function test_filter_with_subset(): void {
		Filters\expectApplied( 'cf65_blocks/patterns' )->andReturn( array( 'faq', 'unbekannt' ) );
		Functions\expect( 'register_block_pattern_category' )->once();
		Functions\expect( 'register_block_pattern' )->once()->with( 'cf65-blocks/faq', \Mockery::type( 'array' ) );

		( new Patterns( self::DIR ) )->register();
	}

	public function test_content_prefers_locale_file(): void {
		$dir = \sys_get_temp_dir() . '/cf65-patterns-' . \uniqid();
		\mkdir( $dir . '/en_US', 0777, true );
		\file_put_contents( $dir . '/faq.html', 'de' );
		\file_put_contents( $dir . '/en_US/faq.html', 'en' );
		\file_put_contents( $dir . '/leer.html', "  \n" );

		$patterns = new Patterns( $dir );
		self::assertSame( 'de', $patterns->content( 'faq' ) );

		Functions\when( 'get_locale' )->justReturn( 'en_US' );
		self::assertSame( 'en', $patterns->content( 'faq' ) );
		self::assertNull( $patterns->content( 'fehlt' ) );
		self::assertNull( $patterns->content( 'leer' ) );
		self::assertNull( $patterns->content( '../faq' ) );

		Functions\when( 'get_locale' )->justReturn( '../x' );
		self::assertSame( 'de', $patterns->content( 'faq' ) );

		\array_map( 'unlink', array( $dir . '/en_US/faq.html', $dir . '/faq.html', $dir . '/leer.html' ) );
		\rmdir( $dir . '/en_US' );
		\rmdir( $dir );
	}
}
