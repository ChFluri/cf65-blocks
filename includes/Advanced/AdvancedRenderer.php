<?php
/**
 * Laufzeit-Anreicherung für Transform und Motion Effects (UMSETZPLAN
 * Kap. 4.5, 4.7): Klassen und Inline-Variablen am äusseren Element eines
 * cf65-Blocks, Stylesheet und Skript nur bei Bedarf.
 *
 * - Transform: Die Werte schreibt der CSS-Generator als Variablen
 *   (`--cf65-tf-*`, Panel „transform“ in panels.json); hier kommt nur die
 *   Klasse `cf65-transform` (bzw. `cf65-transform-hover` für den Übergang)
 *   dazu, die die Variablen anwendet.
 * - Motion: Klassen und Variablen aus Motion::output().
 *
 * Das gespeicherte Markup bleibt unverändert (Kap. 2.2, Schicht 1).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Advanced;

use Cf65\Blocks\Blocks\Registry;
use Cf65\Blocks\Security\Sanitizer;
use Cf65\Blocks\Styles\Panels;

/**
 * `render_block`-Filter für Transform und Motion.
 */
final class AdvancedRenderer {

	public const STYLE_HANDLE = 'cf65-blocks-advanced';

	public const SCRIPT_HANDLE = 'cf65-blocks-motion';

	/** Variablen-Präfix der Transform-Werte. */
	private const TRANSFORM_PREFIX = '--cf65-tf-';

	/**
	 * Konstruktor.
	 *
	 * @param string $plugin_file Absoluter Pfad der Plugin-Hauptdatei.
	 */
	public function __construct( private readonly string $plugin_file ) {}

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_filter( 'render_block', array( $this, 'render' ), 10, 2 );
	}

	/**
	 * Welche Transform-Werte ein Block hat.
	 *
	 * @param array<mixed> $attributes Attribute.
	 * @return array{normal: bool, hover: bool}
	 */
	public static function transform_state( array $attributes ): array {
		$state = array(
			'normal' => false,
			'hover'  => false,
		);
		$panel = Panels::definitions()['transform'] ?? array();
		foreach ( \is_array( $panel['styles'] ?? null ) ? $panel['styles'] : array() as $entry ) {
			$attr     = $entry['attr'] ?? null;
			$property = $entry['property'] ?? null;
			if ( ! \is_string( $attr ) || ! \is_string( $property ) || ! \str_starts_with( $property, self::TRANSFORM_PREFIX ) ) {
				continue;
			}
			$raw    = $attributes[ $attr ] ?? null;
			$values = empty( $entry['responsive'] ) ? array( $raw ) : ( \is_array( $raw ) ? \array_intersect_key( $raw, \array_flip( array( 'desktop', 'tablet', 'mobile' ) ) ) : array() );
			foreach ( $values as $value ) {
				$clean = match ( $entry['type'] ?? null ) {
					'length' => Sanitizer::length( $value ),
					'angle'  => Sanitizer::angle( $value ),
					'number' => Sanitizer::number( $value ),
					default  => null,
				};
				if ( null !== $clean ) {
					$key           = ( 'hover' === ( $entry['state'] ?? null ) ) ? 'hover' : 'normal';
					$state[ $key ] = true;
					break;
				}
			}
		}
		return $state;
	}

	/**
	 * `render_block`-Filter.
	 *
	 * @param string       $content Gerendertes HTML.
	 * @param array<mixed> $block   Geparster Block.
	 */
	public function render( string $content, array $block ): string {
		$name = $block['blockName'] ?? null;
		if ( ! \is_string( $name ) || ! \str_starts_with( $name, Registry::BLOCK_PREFIX ) || '' === $content ) {
			return $content;
		}
		$attributes = \is_array( $block['attrs'] ?? null ) ? $block['attrs'] : array();
		$transform  = self::transform_state( $attributes );
		$motion     = Motion::output( $attributes[ Motion::ATTRIBUTE ] ?? null );
		if ( ! $transform['normal'] && ! $transform['hover'] && null === $motion ) {
			return $content;
		}

		$tags = new \WP_HTML_Tag_Processor( $content );
		if ( ! $tags->next_tag() ) {
			return $content;
		}
		if ( $transform['normal'] || $transform['hover'] ) {
			$tags->add_class( 'cf65-transform' );
		}
		if ( $transform['hover'] ) {
			$tags->add_class( 'cf65-transform-hover' );
		}
		if ( null !== $motion ) {
			foreach ( $motion['classes'] as $class ) {
				$tags->add_class( $class );
			}
			if ( '' !== $motion['style'] ) {
				$style = $tags->get_attribute( 'style' );
				$style = \is_string( $style ) ? \rtrim( \trim( $style ), ';' ) : '';
				$tags->set_attribute( 'style', ( '' === $style ? '' : $style . ';' ) . $motion['style'] );
			}
		}

		$this->enqueue( null !== $motion );
		return $tags->get_updated_html();
	}

	/**
	 * Stylesheet (und für Motion das Skript) laden.
	 *
	 * @param bool $script Skript laden.
	 */
	private function enqueue( bool $script ): void {
		$dir = \dirname( $this->plugin_file ) . '/build/advanced/';
		if ( ! \wp_style_is( self::STYLE_HANDLE, 'registered' ) && \is_readable( $dir . 'index.asset.php' ) ) {
			/** @var array{dependencies: list<non-empty-string>, version: string} $asset */
			$asset = require $dir . 'index.asset.php';
			\wp_register_style( self::STYLE_HANDLE, \plugins_url( 'build/advanced/index.css', $this->plugin_file ), array(), $asset['version'] );
			\wp_style_add_data( self::STYLE_HANDLE, 'rtl', 'replace' );
		}
		\wp_enqueue_style( self::STYLE_HANDLE );

		if ( ! $script ) {
			return;
		}
		$url = \plugins_url( 'build/advanced/motion.js', $this->plugin_file );
		if ( '' !== $url && ! \wp_script_is( self::SCRIPT_HANDLE, 'registered' ) && \is_readable( $dir . 'motion.asset.php' ) ) {
			/** @var array{dependencies: list<non-empty-string>, version: string} $asset */
			$asset = require $dir . 'motion.asset.php';
			\wp_register_script(
				self::SCRIPT_HANDLE,
				$url,
				$asset['dependencies'],
				$asset['version'],
				array(
					'in_footer' => true,
					'strategy'  => 'defer',
				)
			);
		}
		\wp_enqueue_script( self::SCRIPT_HANDLE );
	}
}
