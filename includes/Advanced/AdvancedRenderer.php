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
 * - Hover der umgebenden Box: Klasse `cf65-hover-box` (Bild), weicher
 *   Übergang der Deckkraft: `cf65-opacity-hover`.
 * - Motion: Klassen und Variablen aus Motion::output().
 * - Shape Divider: SVG-Lagen vor dem schliessenden Tag (Dividers).
 * - Rahmen-Animation: Licht-Element vor dem schliessenden Tag
 *   (BorderAnimation), reines CSS.
 * - Hintergrundvideo: `<video>` und Pause-Knopf (BackgroundVideo) mit
 *   eigenem Skript.
 * - Farbschicht über dem Hintergrundbild: Klasse `cf65-has-overlay`, Werte
 *   aus dem CSS-Generator (`--cf65-ov-*`).
 * - Sichtbarkeit: Klassen `cf65-hide-<gerät>` (Visibility).
 * - Blob-Maske: Klasse `cf65-blob` und Variable `--cf65-blob` (Shapes).
 * - Icon-Block: Verläufe und Hintergrundform (IconStyle), SVG-Verlauf nach
 *   dem öffnenden Tag.
 *
 * Das gespeicherte Markup bleibt unverändert (Kap. 2.2, Schicht 1).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Advanced;

use Cf65\Blocks\Blocks\Registry;
use Cf65\Blocks\Blocks\TabsRenderer;
use Cf65\Blocks\Security\Sanitizer;
use Cf65\Blocks\Styles\Panels;

/**
 * `render_block`-Filter für Transform und Motion.
 */
final class AdvancedRenderer {

	public const STYLE_HANDLE = 'cf65-blocks-advanced';

	public const SCRIPT_HANDLE = 'cf65-blocks-motion';

	public const VIDEO_HANDLE = 'cf65-blocks-background-video';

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
	 * Was ein Block zur Laufzeit erhält (rein, ohne HTML-API testbar).
	 *
	 * @param string       $name       Blockname.
	 * @param array<mixed> $attributes Attribute.
	 * @return array{classes: list<string>, style: string, prepend: string, append: string, script: bool}|null Null = nichts zu tun.
	 */
	public static function decoration( string $name, array $attributes ): ?array {
		$classes = array();
		$style   = array();
		$prepend = '';
		$append  = '';

		$transform = self::transform_state( $attributes );
		if ( $transform['normal'] || $transform['hover'] ) {
			$classes[] = 'cf65-transform';
		}
		if ( $transform['hover'] ) {
			$classes[] = 'cf65-transform-hover';
		}

		if ( null !== Sanitizer::number( $attributes['styleOpacityHover'] ?? null ) ) {
			$classes[] = 'cf65-opacity-hover';
		}
		if ( true === ( $attributes['styleHoverParent'] ?? null ) ) {
			$classes[] = 'cf65-hover-box';
		}

		if ( \in_array( 'absolute', (array) ( $attributes['stylePosition'] ?? array() ), true ) ) {
			// Der umgebende cf65-Block wird Bezugspunkt (advanced.scss).
			$classes[] = 'cf65-is-absolute';
		}

		$motion = Motion::output( $attributes[ Motion::ATTRIBUTE ] ?? null );
		if ( null !== $motion ) {
			$classes = \array_merge( $classes, $motion['classes'] );
			$style[] = $motion['style'];
		}

		foreach ( array( 'styleOverlayColor', 'styleOverlayColorHover', 'styleOverlayColor2' ) as $color ) {
			if ( null !== Sanitizer::color( $attributes[ $color ] ?? null ) ) {
				$classes[] = 'cf65-has-overlay';
				break;
			}
		}
		$classes = \array_merge( $classes, Visibility::classes( $attributes[ Visibility::ATTRIBUTE ] ?? null ) );

		$blob = Shapes::blob_url( $attributes['styleBlob'] ?? null );
		if ( null !== $blob ) {
			$classes[] = 'cf65-blob';
			$style[]   = '--cf65-blob:' . $blob;
		}

		$video = BackgroundVideo::markup( $attributes[ BackgroundVideo::ATTRIBUTE ] ?? null );
		if ( '' !== $video ) {
			$classes[] = BackgroundVideo::CLASS_NAME;
			$append   .= $video;
		}

		$dividers = Dividers::markup( $attributes[ Dividers::ATTRIBUTE ] ?? null );
		if ( '' !== $dividers ) {
			$classes[] = 'cf65-has-dividers';
			$append   .= $dividers;
		}

		$border = BorderAnimation::markup( $attributes );
		if ( '' !== $border ) {
			$classes[] = 'cf65-has-border-anim';
			$append   .= $border;
		}

		if ( IconStyle::BLOCK === $name ) {
			$icon    = IconStyle::output( $attributes );
			$classes = \array_merge( $classes, $icon['classes'] );
			$style[] = $icon['style'];
			$prepend = $icon['defs'];
		}

		if ( array() === $classes ) {
			return null;
		}
		return array(
			'classes' => $classes,
			'style'   => \implode( ';', \array_filter( $style, static fn ( string $part ): bool => '' !== $part ) ),
			'prepend' => $prepend,
			'append'  => $append,
			'script'  => null !== $motion,
		);
	}

	/**
	 * HTML vor dem letzten schliessenden Tag einsetzen (Ende des Blocks).
	 *
	 * @param string $html   HTML.
	 * @param string $insert Einzusetzen.
	 */
	public static function insert_before_close_tag( string $html, string $insert ): string {
		$position = \strrpos( $html, '</' );
		return false === $position ? $html : \substr_replace( $html, $insert, $position, 0 );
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
		$decoration = self::decoration( $name, $attributes );
		if ( null === $decoration ) {
			return $content;
		}

		$tags = new \WP_HTML_Tag_Processor( $content );
		if ( ! $tags->next_tag() ) {
			return $content;
		}
		foreach ( $decoration['classes'] as $class ) {
			$tags->add_class( $class );
		}
		if ( '' !== $decoration['style'] ) {
			$style = $tags->get_attribute( 'style' );
			$style = \is_string( $style ) ? \rtrim( \trim( $style ), ';' ) : '';
			$tags->set_attribute( 'style', ( '' === $style ? '' : $style . ';' ) . $decoration['style'] );
		}
		$html = $tags->get_updated_html();
		if ( '' !== $decoration['prepend'] ) {
			$html = TabsRenderer::insert_after_open_tag( $html, $decoration['prepend'] );
		}
		if ( '' !== $decoration['append'] ) {
			$html = self::insert_before_close_tag( $html, $decoration['append'] );
		}

		$this->enqueue_style();
		if ( $decoration['script'] ) {
			$this->enqueue_script( self::SCRIPT_HANDLE, 'motion' );
		}
		if ( \in_array( BackgroundVideo::CLASS_NAME, $decoration['classes'], true ) ) {
			$this->enqueue_script( self::VIDEO_HANDLE, 'video' );
		}
		return $html;
	}

	/**
	 * Stylesheet laden.
	 */
	private function enqueue_style(): void {
		$dir = \dirname( $this->plugin_file ) . '/build/advanced/';
		if ( ! \wp_style_is( self::STYLE_HANDLE, 'registered' ) && \is_readable( $dir . 'index.asset.php' ) ) {
			/** @var array{dependencies: list<non-empty-string>, version: string} $asset */
			$asset = require $dir . 'index.asset.php';
			\wp_register_style( self::STYLE_HANDLE, \plugins_url( 'build/advanced/index.css', $this->plugin_file ), array(), $asset['version'] );
			\wp_style_add_data( self::STYLE_HANDLE, 'rtl', 'replace' );
		}
		\wp_enqueue_style( self::STYLE_HANDLE );
	}

	/**
	 * Skript aus build/advanced laden.
	 *
	 * @param non-empty-string $handle Handle.
	 * @param string           $name   Dateiname ohne Endung.
	 */
	private function enqueue_script( string $handle, string $name ): void {
		$dir = \dirname( $this->plugin_file ) . '/build/advanced/';
		$url = \plugins_url( 'build/advanced/' . $name . '.js', $this->plugin_file );
		if ( '' !== $url && ! \wp_script_is( $handle, 'registered' ) && \is_readable( $dir . $name . '.asset.php' ) ) {
			/** @var array{dependencies: list<non-empty-string>, version: string} $asset */
			$asset = require $dir . $name . '.asset.php';
			\wp_register_script(
				$handle,
				$url,
				$asset['dependencies'],
				$asset['version'],
				array(
					'in_footer' => true,
					'strategy'  => 'defer',
				)
			);
		}
		\wp_enqueue_script( $handle );
	}
}
