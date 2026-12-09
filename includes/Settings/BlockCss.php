<?php
/**
 * Block CSS Customizer (UMSETZPLAN E20, Phase 9B): eigenes CSS pro Blocktyp.
 *
 * Gleiche Regeln wie das eigene CSS am Block (E16, `Advanced\CustomCss`),
 * begrenzt auf die Klasse des Blocktyps (`.wp-block-cf65-<name>`). Ausgegeben
 * wird es nur auf Seiten, auf denen der Block vorkommt, und zwar vor dem CSS
 * der einzelnen Blöcke: Einstellungen am Block haben bei gleicher
 * Spezifität Vorrang. Im Editor gilt das CSS aller Blocktypen.
 *
 * Ändern nur mit `manage_options` und `unfiltered_html`.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Settings;

use Cf65\Blocks\Advanced\CustomCss;
use Cf65\Blocks\Blocks\Registry;
use const Cf65\Blocks\VERSION;

/**
 * CSS pro Blocktyp.
 */
final class BlockCss {

	public const OPTION = 'cf65_blocks_block_css';

	public const CAPABILITY = 'unfiltered_html';

	public const EDITOR_HANDLE = 'cf65-blocks-block-css';

	private const BLOCK_PATTERN = '#^cf65/[a-z0-9-]{1,64}$#D';

	/**
	 * Umgewandeltes CSS pro Blocktyp (pro Anfrage).
	 *
	 * @var array<string, string>
	 */
	private static array $memo = array();

	/**
	 * Geprüfte Eingaben (pro Anfrage).
	 *
	 * @var array<string, string>|null
	 */
	private static ?array $config = null;

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_action( 'enqueue_block_assets', array( $this, 'enqueue_editor' ) );
		\add_action( 'update_option_' . self::OPTION, array( self::class, 'flush' ) );
		\add_action( 'add_option_' . self::OPTION, array( self::class, 'flush' ) );
	}

	/**
	 * Zwischenspeicher leeren (nach dem Speichern, in Tests).
	 */
	public static function flush(): void {
		self::$memo   = array();
		self::$config = null;
	}

	/**
	 * Gespeichertes CSS pro Blocktyp (Eingabe, nicht umgewandelt).
	 *
	 * @return array<string, string>
	 */
	public static function get(): array {
		return self::sanitize( \get_option( self::OPTION, array() ) );
	}

	/**
	 * Prüft die Eingaben: nur cf65-Blocknamen, Text wie beim eigenen CSS am
	 * Block (Länge, Zeichen). Leere Einträge entfallen.
	 *
	 * @param mixed $value Rohwert.
	 * @return array<string, string>
	 */
	public static function sanitize( mixed $value ): array {
		$result = array();
		if ( ! \is_array( $value ) ) {
			return $result;
		}
		foreach ( $value as $name => $css ) {
			$name = (string) $name;
			$css  = 1 === \preg_match( self::BLOCK_PATTERN, $name ) ? CustomCss::sanitize( $css ) : null;
			if ( null !== $css && '' !== \trim( $css ) ) {
				$result[ $name ] = $css;
			}
		}
		\ksort( $result );
		return $result;
	}

	/**
	 * Selektor eines Blocktyps.
	 *
	 * @param string $name Blockname (`cf65/heading`).
	 */
	public static function scope( string $name ): string {
		return '.wp-block-' . \str_replace( '/', '-', $name );
	}

	/**
	 * Geprüftes CSS eines Blocktyps ('' ohne Eintrag).
	 *
	 * @param string $name Blockname.
	 */
	public static function css( string $name ): string {
		if ( ! isset( self::$memo[ $name ] ) ) {
			self::$config      ??= self::get();
			$input               = \str_starts_with( $name, Registry::BLOCK_PREFIX ) ? ( self::$config[ $name ] ?? null ) : null;
			self::$memo[ $name ] = null === $input ? '' : CustomCss::scope_to( self::scope( $name ), $input );
		}
		return self::$memo[ $name ];
	}

	/**
	 * Alle cf65-Blöcke (auch Unterblöcke) mit ihrer Selektorliste
	 * (`supports.cf65.selectors`), nach Titel sortiert.
	 *
	 * @return list<array{name: string, title: string, selectors: object}>
	 */
	public static function blocks(): array {
		$list = array();
		foreach ( \WP_Block_Type_Registry::get_instance()->get_all_registered() as $name => $type ) {
			if ( ! \str_starts_with( (string) $name, Registry::BLOCK_PREFIX ) ) {
				continue;
			}
			$cf65      = \is_array( $type->supports ) && \is_array( $type->supports['cf65'] ?? null ) ? $type->supports['cf65'] : array();
			$selectors = array();
			foreach ( \is_array( $cf65['selectors'] ?? null ) ? $cf65['selectors'] : array() as $label => $selector ) {
				if ( \is_string( $selector ) ) {
					$selectors[ (string) $label ] = $selector;
				}
			}
			$title  = \trim( (string) \preg_replace( '#\s*\(cf65\)$#', '', $type->title ) );
			$list[] = array(
				'name'      => (string) $name,
				'title'     => '' !== $title ? $title : (string) $name,
				// Leeres Array wäre in JSON eine Liste.
				'selectors' => (object) $selectors,
			);
		}
		\usort( $list, static fn ( array $a, array $b ): int => \strcasecmp( $a['title'], $b['title'] ) );
		return $list;
	}

	/**
	 * Im Editor (auch im Iframe) das CSS aller Blocktypen laden.
	 */
	public function enqueue_editor(): void {
		if ( ! \is_admin() ) {
			return;
		}
		$css = '';
		foreach ( \array_keys( self::get() ) as $name ) {
			$css .= self::css( $name );
		}
		if ( '' === $css ) {
			return;
		}
		\wp_register_style( self::EDITOR_HANDLE, false, array(), VERSION );
		\wp_add_inline_style( self::EDITOR_HANDLE, $css );
		\wp_enqueue_style( self::EDITOR_HANDLE );
	}
}
