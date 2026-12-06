<?php
/**
 * Formen-Bibliothek (UMSETZPLAN Kap. 4.7): Trenner-/Divider-Formen
 * (includes/Blocks/shapes.json) und Blob-Formen (blobs.json).
 *
 * Pfade stammen ausschliesslich aus diesen Dateien und werden zusätzlich
 * auf erlaubte Zeichen geprüft. Spiegel: src/advanced/shapes.js.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Advanced;

/**
 * Lädt und liefert Formen.
 */
final class Shapes {

	/** Erlaubte Zeichen in Pfaddaten. */
	private const PATH = '/^[MLHVCSQTAZmlhvcsqtaz0-9 .,\-]+$/D';

	/**
	 * Geladene Listen (Datei → Name → Pfad).
	 *
	 * @var array<string, array<string, string>>
	 */
	private static array $cache = array();

	/**
	 * Divider-/Trenner-Formen (viewBox 0 0 1000 100).
	 *
	 * @return array<string, string>
	 */
	public static function dividers(): array {
		return self::load( \dirname( __DIR__ ) . '/Blocks/shapes.json' );
	}

	/**
	 * Blob-Formen (viewBox 0 0 200 200).
	 *
	 * @return array<string, string>
	 */
	public static function blobs(): array {
		return self::load( __DIR__ . '/blobs.json' );
	}

	/**
	 * Gültiger Blob-Name oder null.
	 *
	 * @param mixed $value Rohwert.
	 */
	public static function blob_name( mixed $value ): ?string {
		return \is_string( $value ) && isset( self::blobs()[ $value ] ) ? $value : null;
	}

	/**
	 * CSS-Wert `url("data:…")` einer Blob-Form als Maske; null bei
	 * unbekanntem Namen. Spiegel: `blobUrl()` in src/advanced/shapes.js.
	 *
	 * @param mixed $name Blob-Name.
	 */
	public static function blob_url( mixed $name ): ?string {
		$name = self::blob_name( $name );
		if ( null === $name ) {
			return null;
		}
		$svg = "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Cpath d='" . self::blobs()[ $name ] . "'/%3E%3C/svg%3E";
		return 'url("data:image/svg+xml,' . $svg . '")';
	}

	/**
	 * Lädt eine Formen-Datei.
	 *
	 * @param string $file Pfad.
	 * @return array<string, string>
	 */
	private static function load( string $file ): array {
		if ( ! isset( self::$cache[ $file ] ) ) {
			$json   = \is_readable( $file ) ? \file_get_contents( $file ) : false; // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Lokale Plugin-Datei.
			$data   = \is_string( $json ) ? \json_decode( $json, true ) : null;
			$shapes = array();
			foreach ( \is_array( $data ) ? $data : array() as $name => $path ) {
				if ( \is_string( $name ) && ! \str_starts_with( $name, '$' ) && \is_string( $path ) && 1 === \preg_match( self::PATH, $path ) ) {
					$shapes[ $name ] = $path;
				}
			}
			self::$cache[ $file ] = $shapes;
		}
		return self::$cache[ $file ];
	}
}
