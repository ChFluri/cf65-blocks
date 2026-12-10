<?php
/**
 * Übersetzungen aus dem Plugin-Ordner `languages/`.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\I18n;

use Cf65\Blocks\Blocks\Registry;

/**
 * Lädt die Textdomain und verbindet die Block-Skripte mit ihren JSON-Dateien.
 *
 * WordPress sucht Übersetzungen sonst nur unter `wp-content/languages`.
 * Für Block-Skripte aus block.json setzt WordPress die Textdomain, aber keinen
 * Pfad – darum wird er hier für jedes Editor-Skript eines cf65-Blocks ergänzt.
 */
final class Translations {

	public const DOMAIN = 'cf65-blocks';

	/**
	 * Konstruktor.
	 *
	 * @param string $plugin_file Absoluter Pfad zur Plugin-Hauptdatei.
	 */
	public function __construct( private readonly string $plugin_file ) {}

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		// Vor der Block-Registrierung (init, 10), die block.json-Texte übersetzt.
		\add_action( 'init', array( $this, 'load_textdomain' ), 0 );
		\add_action( 'enqueue_block_editor_assets', array( $this, 'set_block_script_translations' ), 1 );
	}

	/**
	 * Textdomain aus `languages/` laden.
	 */
	public function load_textdomain(): void {
		// phpcs:ignore PluginCheck.CodeAnalysis.DiscouragedFunctions.load_plugin_textdomainFound -- Plugin wird nicht über WordPress.org verteilt.
		\load_plugin_textdomain( self::DOMAIN, false, \dirname( \plugin_basename( $this->plugin_file ) ) . '/languages' );
	}

	/**
	 * Übersetzungspfad für die Editor-Skripte aller cf65-Blöcke setzen.
	 */
	public function set_block_script_translations(): void {
		$path = \dirname( $this->plugin_file ) . '/languages';
		foreach ( \WP_Block_Type_Registry::get_instance()->get_all_registered() as $name => $block_type ) {
			if ( ! \str_starts_with( $name, Registry::BLOCK_PREFIX ) ) {
				continue;
			}
			foreach ( $block_type->editor_script_handles as $handle ) {
				\wp_set_script_translations( $handle, self::DOMAIN, $path );
			}
		}
	}
}
