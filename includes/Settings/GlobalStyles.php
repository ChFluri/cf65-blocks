<?php
/**
 * Globale Farben und Typografie (UMSETZPLAN Kap. 5, E17).
 *
 * - Farben: eine Palette. Jede Farbe ist eine CSS-Variable
 *   (`--cf65-color-<slug>`) und erscheint in der Farbauswahl aller Blöcke;
 *   ihr Wert dort ist die Variable. Blöcke speichern also den Verweis, und
 *   eine Änderung wirkt ohne Neuspeichern auf der ganzen Website.
 * - Typografie: nur für cf65-Blöcke (Überschrift, Untertitel, Text, Button).
 *   Selektoren mit der Spezifität einer Klasse: stärker als Element-Regeln
 *   des Themes; gegen die Einstellungen am Block (`.cf65-<id>`) entscheidet
 *   die Reihenfolge – deren Stylesheet hängt von diesem ab.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Settings;

use Cf65\Blocks\Security\Sanitizer;
use Cf65\Blocks\Styles\CssGenerator;
use const Cf65\Blocks\VERSION;

/**
 * Prüft, speichert und gibt globale Stile aus.
 */
final class GlobalStyles {

	public const OPTION = 'cf65_blocks_global';

	public const HANDLE = 'cf65-blocks-global';

	/** Präfix der CSS-Variablen. */
	public const COLOR_VARIABLE = '--cf65-color-';

	private const MAX_COLORS = 50;

	/**
	 * Blocksy begrenzt den Inhalt auf einen Teil des Fensters. Blöcke mit
	 * maximaler Breite füllen deshalb nur diesen Teil (`styleMaxWidth`).
	 */
	public const FILL = ':where([class*="wp-block-cf65-"]){--cf65-fill:initial}'
		. ':where(.is-layout-constrained>[class*="wp-block-cf65-"]:not(.alignwide,.alignfull)){--cf65-fill:var(--theme-block-width)}';

	/**
	 * Helle und dunkle Grundfarbe für Vorlagen (Patterns), passend zum Theme:
	 * zuerst die Theme-Farben `base`/`contrast` (z. B. Twenty Twenty-Five),
	 * sonst die Palette von Blocksy, sonst Weiss bzw. Dunkelgrau.
	 */
	public const THEME_COLORS = ':root{'
		. '--cf65-base:var(--wp--preset--color--base,var(--theme-palette-color-8,#fff));'
		. '--cf65-contrast:var(--wp--preset--color--contrast,var(--theme-palette-color-4,#111));'
		. '--cf65-font-sans:' . self::SYSTEM_FONTS['system-sans'] . ';'
		. '--cf65-font-serif:' . self::SYSTEM_FONTS['system-serif'] . ';'
		. '--cf65-font-mono:' . self::SYSTEM_FONTS['system-mono']
		. '}';

	private const SLUG = '/^[a-z0-9](?:[a-z0-9-]{0,28}[a-z0-9])?$/D';

	/** Element → Selektor. */
	public const ELEMENTS = array(
		'h1'       => '.cf65-heading:where(h1)',
		'h2'       => '.cf65-heading:where(h2)',
		'h3'       => '.cf65-heading:where(h3)',
		'h4'       => '.cf65-heading:where(h4)',
		'h5'       => '.cf65-heading:where(h5)',
		'h6'       => '.cf65-heading:where(h6)',
		'subtitle' => '.cf65-subtitle',
		'text'     => '.cf65-text',
		'button'   => '.cf65-button__link',
	);

	/** Systemschriften. */
	public const SYSTEM_FONTS = array(
		'system-sans'  => 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
		'system-serif' => 'Georgia, Cambria, "Times New Roman", serif',
		'system-mono'  => 'ui-monospace, Menlo, Consolas, monospace',
	);

	private const FONT_VARIABLE = '/^var\(--wp--preset--font-family--[a-z0-9-]{1,60}\)$/D';

	private const WEIGHTS = array( '100', '200', '300', '400', '500', '600', '700', '800', '900' );

	private const TRANSFORMS = array( 'none', 'uppercase', 'lowercase', 'capitalize' );

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_action( 'init', array( $this, 'register_style' ) );
		\add_action( 'enqueue_block_assets', array( $this, 'enqueue' ) );
		\add_filter( 'wp_theme_json_data_theme', array( $this, 'add_palette' ) );
	}

	/**
	 * Gespeicherte Werte (geprüft).
	 *
	 * @return array{colors: list<array{slug: string, name: string, color: string}>, typography: array<string, array<string, mixed>>}
	 */
	public static function get(): array {
		return self::sanitize( \get_option( self::OPTION, array() ) );
	}

	/**
	 * Prüft Farben und Typografie; Ungültiges entfällt.
	 *
	 * @param mixed $value Rohwert.
	 * @return array{colors: list<array{slug: string, name: string, color: string}>, typography: array<string, array<string, mixed>>}
	 */
	public static function sanitize( mixed $value ): array {
		$value      = \is_array( $value ) ? $value : array();
		$colors     = array();
		$typography = array();

		foreach ( \is_array( $value['colors'] ?? null ) ? $value['colors'] : array() as $entry ) {
			$slug = \is_array( $entry ) ? ( $entry['slug'] ?? null ) : null;
			if ( ! \is_string( $slug ) || 1 !== \preg_match( self::SLUG, $slug ) || isset( $colors[ ' ' . $slug ] ) || \count( $colors ) >= self::MAX_COLORS ) {
				continue;
			}
			$color = Sanitizer::color( $entry['color'] ?? null );
			$name  = \is_string( $entry['name'] ?? null ) ? \mb_substr( \sanitize_text_field( $entry['name'] ), 0, 60 ) : '';
			// Keine Verweise: eine Farbe könnte sonst auf sich selbst zeigen.
			if ( null === $color || \str_starts_with( $color, 'var(' ) ) {
				continue;
			}
			// Leerzeichen: PHP macht sonst aus „123“ einen Zahlenschlüssel.
			$colors[ ' ' . $slug ] = array(
				'slug'  => $slug,
				'name'  => '' === $name ? $slug : $name,
				'color' => $color,
			);
		}

		$raw = \is_array( $value['typography'] ?? null ) ? $value['typography'] : array();
		foreach ( \array_keys( self::ELEMENTS ) as $element ) {
			$clean = self::sanitize_element( $raw[ $element ] ?? null );
			if ( array() !== $clean ) {
				$typography[ $element ] = $clean;
			}
		}

		return array(
			'colors'     => \array_values( $colors ),
			'typography' => $typography,
		);
	}

	/**
	 * Werte eines Typografie-Elements.
	 *
	 * @param mixed $value Rohwert.
	 * @return array<string, mixed>
	 */
	private static function sanitize_element( mixed $value ): array {
		if ( ! \is_array( $value ) ) {
			return array();
		}
		$family = $value['fontFamily'] ?? null;
		$size   = array();
		foreach ( \array_keys( CssGenerator::DEVICES ) as $device ) {
			$size[ $device ] = Sanitizer::length( \is_array( $value['fontSize'] ?? null ) ? ( $value['fontSize'][ $device ] ?? null ) : null );
		}
		$size  = \array_filter( $size, \is_string( ... ) );
		$known = \is_string( $family ) && ( isset( self::SYSTEM_FONTS[ $family ] ) || 1 === \preg_match( self::FONT_VARIABLE, $family ) );

		return \array_filter(
			array(
				'fontFamily'    => $known ? $family : null,
				'fontSize'      => array() === $size ? null : $size,
				'fontWeight'    => Sanitizer::enum( $value['fontWeight'] ?? null, self::WEIGHTS ),
				'lineHeight'    => Sanitizer::number( $value['lineHeight'] ?? null ),
				'letterSpacing' => Sanitizer::length( $value['letterSpacing'] ?? null ),
				'textTransform' => Sanitizer::enum( $value['textTransform'] ?? null, self::TRANSFORMS ),
				'color'         => Sanitizer::color( $value['color'] ?? null ),
			),
			static fn ( mixed $entry ): bool => null !== $entry
		);
	}

	/**
	 * CSS der globalen Stile.
	 *
	 * @param mixed $value Rohwert (wird geprüft).
	 */
	public static function css( mixed $value ): string {
		$data      = self::sanitize( $value );
		$variables = array();
		foreach ( $data['colors'] as $color ) {
			$variables[] = self::COLOR_VARIABLE . $color['slug'] . ':' . $color['color'];
		}
		$css   = array() === $variables ? '' : ':root{' . \implode( ';', $variables ) . '}';
		$media = array();
		$names = array(
			'fontFamily'    => 'font-family',
			'fontWeight'    => 'font-weight',
			'lineHeight'    => 'line-height',
			'letterSpacing' => 'letter-spacing',
			'textTransform' => 'text-transform',
			'color'         => 'color',
		);

		foreach ( $data['typography'] as $element => $values ) {
			$selector     = self::ELEMENTS[ $element ];
			$declarations = array();
			foreach ( $names as $key => $property ) {
				if ( \is_string( $values[ $key ] ?? null ) ) {
					$declarations[] = $property . ':' . ( self::SYSTEM_FONTS[ $values[ $key ] ] ?? $values[ $key ] );
				}
			}
			foreach ( \is_array( $values['fontSize'] ?? null ) ? $values['fontSize'] : array() as $device => $size ) {
				if ( 'desktop' === $device ) {
					$declarations[] = 'font-size:' . $size;
				} else {
					$media[ $device ] = ( $media[ $device ] ?? '' ) . $selector . '{font-size:' . $size . '}';
				}
			}
			if ( array() !== $declarations ) {
				$css .= $selector . '{' . \implode( ';', $declarations ) . '}';
			}
		}
		// Reihenfolge Desktop → Tablet → Mobil.
		foreach ( CssGenerator::DEVICES as $device => $query ) {
			if ( isset( $media[ $device ] ) ) {
				$css .= '@media ' . $query . '{' . $media[ $device ] . '}';
			}
		}
		return $css;
	}

	/**
	 * Stylesheet registrieren – immer, weil das Block-CSS davon abhängt.
	 */
	public function register_style(): void {
		\wp_register_style( self::HANDLE, false, array(), VERSION );
		\wp_add_inline_style( self::HANDLE, self::THEME_COLORS . self::FILL . self::css( \get_option( self::OPTION, array() ) ) );
	}

	/**
	 * Im Frontend, im Editor und im Editor-Iframe laden.
	 */
	public function enqueue(): void {
		\wp_enqueue_style( self::HANDLE );
	}

	/**
	 * `wp_theme_json_data_theme`: Farben an die Palette des Themes anhängen.
	 *
	 * @param \WP_Theme_JSON_Data $theme_json Daten des Themes.
	 */
	public function add_palette( \WP_Theme_JSON_Data $theme_json ): \WP_Theme_JSON_Data {
		$colors = self::get()['colors'];
		if ( array() === $colors ) {
			return $theme_json;
		}
		$data    = $theme_json->get_data();
		$palette = $data['settings']['color']['palette'] ?? array();
		$palette = \is_array( $palette ) ? ( $palette['theme'] ?? $palette ) : array();
		if ( ! \is_array( $palette ) || ! \array_is_list( $palette ) || array() === $palette ) {
			// Klassische Themes: Palette aus add_theme_support() nicht verdrängen.
			$support = \get_theme_support( 'editor-color-palette' );
			$palette = \is_array( $support ) && \is_array( $support[0] ?? null ) ? \array_values( $support[0] ) : array();
		}
		foreach ( $colors as $color ) {
			$palette[] = array(
				'slug'  => 'cf65-' . $color['slug'],
				'name'  => $color['name'],
				'color' => 'var(' . self::COLOR_VARIABLE . $color['slug'] . ')',
			);
		}
		return $theme_json->update_with(
			array(
				'version'  => $data['version'] ?? 3,
				'settings' => array( 'color' => array( 'palette' => $palette ) ),
			)
		);
	}

	/**
	 * Wählbare Schriften: Theme und Schriftbibliothek, dann System.
	 *
	 * @return list<array{value: string, label: string}>
	 */
	public static function fonts(): array {
		$fonts    = array();
		$families = \wp_get_global_settings( array( 'typography', 'fontFamilies' ) );
		foreach ( array( 'theme', 'custom' ) as $origin ) {
			foreach ( \is_array( $families[ $origin ] ?? null ) ? $families[ $origin ] : array() as $family ) {
				$slug  = \is_array( $family ) && \is_string( $family['slug'] ?? null ) ? \_wp_to_kebab_case( $family['slug'] ) : '';
				$value = 'var(--wp--preset--font-family--' . $slug . ')';
				if ( 1 === \preg_match( self::FONT_VARIABLE, $value ) ) {
					$fonts[ $value ] = array(
						'value' => $value,
						'label' => \is_string( $family['name'] ?? null ) ? $family['name'] : $slug,
					);
				}
			}
		}
		$fonts[] = array(
			'value' => 'system-sans',
			'label' => \__( 'System (serifenlos)', 'cf65-blocks' ),
		);
		$fonts[] = array(
			'value' => 'system-serif',
			'label' => \__( 'System (Serifen)', 'cf65-blocks' ),
		);
		$fonts[] = array(
			'value' => 'system-mono',
			'label' => \__( 'System (Schreibmaschine)', 'cf65-blocks' ),
		);
		return \array_values( $fonts );
	}

	/**
	 * Schriften für die Auswahl am Block; dort sind auch Systemschriften Variablen.
	 *
	 * @return list<array{value: string, label: string}>
	 */
	public static function block_fonts(): array {
		return \array_map(
			static fn ( array $font ): array => array(
				'value' => isset( self::SYSTEM_FONTS[ $font['value'] ] )
					? 'var(--cf65-font-' . \substr( $font['value'], \strlen( 'system-' ) ) . ')'
					: $font['value'],
				'label' => $font['label'],
			),
			self::fonts()
		);
	}
}
