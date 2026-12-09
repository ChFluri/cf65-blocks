<?php
/**
 * Import/Export aller cf65-Einstellungen (UMSETZPLAN E20, Phase 9B).
 *
 * Eine JSON-Datei mit wählbaren Bereichen. Beim Import wird jeder Bereich
 * vollständig ersetzt und neu geprüft, als käme er aus der Einstellungsseite:
 * Icons werden wie hochgeladene SVG-Dateien eingelesen, Block-Stile und
 * Rollen nur für vorhandene Blöcke und Rollen übernommen. CSS pro Blocktyp
 * nur, wenn die importierende Person `unfiltered_html` hat (bzw. über WP-CLI).
 *
 * Genutzt von der Einstellungsseite (REST) und von `wp cf65 settings`.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Settings;

use Cf65\Blocks\Icons\CustomIcons;
use const Cf65\Blocks\VERSION;

/**
 * Export und Import der Einstellungen.
 */
final class SettingsTransfer {

	public const FORMAT = 'cf65-blocks-settings';

	public const FORMAT_VERSION = 1;

	/** Bereiche in fester Reihenfolge. */
	public const AREAS = array( 'global', 'styles', 'icons', 'roles', 'blockCss', 'options' );

	/** Grösste Datei, die importiert wird (Bytes). */
	public const MAX_BYTES = 5 * 1024 * 1024;

	/**
	 * Bereiche aus einer Eingabe (unbekannte entfallen, leer = alle).
	 *
	 * @param mixed $value Liste oder kommagetrennter Text.
	 * @return list<string>
	 */
	public static function areas( mixed $value ): array {
		if ( \is_string( $value ) ) {
			$value = \array_map( 'trim', \explode( ',', $value ) );
		}
		if ( ! \is_array( $value ) || array() === $value ) {
			return self::AREAS;
		}
		return \array_values( \array_intersect( self::AREAS, $value ) );
	}

	/**
	 * Exportiert die gewählten Bereiche.
	 *
	 * @param string[] $areas Bereiche.
	 * @return array{format: string, version: int, plugin: string, site: string, date: string, areas: object}
	 */
	public static function export( array $areas ): array {
		$data = array();
		foreach ( self::AREAS as $area ) {
			if ( \in_array( $area, $areas, true ) ) {
				$data[ $area ] = self::read( $area );
			}
		}
		return array(
			'format'  => self::FORMAT,
			'version' => self::FORMAT_VERSION,
			'plugin'  => VERSION,
			'site'    => \home_url(),
			'date'    => \gmdate( 'c' ),
			// Leeres Array wäre in JSON eine Liste.
			'areas'   => (object) $data,
		);
	}

	/**
	 * Prüft eine Datei: Format und enthaltene Bereiche.
	 *
	 * @param mixed $file Dekodierte Datei.
	 * @return list<string>|string Enthaltene Bereiche oder Fehlermeldung.
	 */
	public static function check( mixed $file ): array|string {
		if ( ! \is_array( $file ) || self::FORMAT !== ( $file['format'] ?? null ) || ! \is_array( $file['areas'] ?? null ) ) {
			return \__( 'Die Datei ist kein Export von cf65 Blocks.', 'cf65-blocks' );
		}
		if ( ! \is_int( $file['version'] ?? null ) || $file['version'] > self::FORMAT_VERSION ) {
			return \__( 'Die Datei stammt aus einer neueren Version von cf65 Blocks. Bitte zuerst das Plugin aktualisieren.', 'cf65-blocks' );
		}
		return \array_values( \array_intersect( self::AREAS, \array_keys( $file['areas'] ) ) );
	}

	/**
	 * Importiert die gewählten Bereiche, die in der Datei vorkommen.
	 *
	 * @param mixed    $file      Dekodierte Datei.
	 * @param string[] $areas     Gewünschte Bereiche.
	 * @param bool     $allow_css CSS pro Blocktyp übernehmen.
	 * @return array{imported: list<string>, skipped: list<string>, messages: list<string>}|string Bericht oder Fehlermeldung.
	 */
	public static function import( mixed $file, array $areas, bool $allow_css ): array|string {
		$present = self::check( $file );
		if ( \is_string( $present ) ) {
			return $present;
		}
		/** @var array{areas: array<string, mixed>} $file */
		$report = array(
			'imported' => array(),
			'skipped'  => array(),
			'messages' => array(),
		);
		foreach ( self::AREAS as $area ) {
			if ( ! \in_array( $area, $areas, true ) || ! \in_array( $area, $present, true ) ) {
				continue;
			}
			if ( 'blockCss' === $area && ! $allow_css ) {
				$report['skipped'][]  = $area;
				$report['messages'][] = \__( 'CSS pro Blocktyp wurde nicht übernommen: Dafür ist die Berechtigung „unfiltered_html“ nötig.', 'cf65-blocks' );
				continue;
			}
			$report['messages']   = \array_merge( $report['messages'], self::write( $area, $file['areas'][ $area ] ) );
			$report['imported'][] = $area;
		}
		return $report;
	}

	/**
	 * Aktueller Stand eines Bereichs.
	 *
	 * @param string $area Bereich.
	 */
	private static function read( string $area ): mixed {
		switch ( $area ) {
			case 'global':
				$global = GlobalStyles::get();
				return array(
					'colors'     => $global['colors'],
					'typography' => (object) $global['typography'],
				);
			case 'styles':
				return BlockStyles::export();
			case 'icons':
				return (object) CustomIcons::export();
			case 'roles':
				return (object) RoleManager::get();
			case 'blockCss':
				return (object) BlockCss::get();
			default:
				return SettingsPage::options();
		}
	}

	/**
	 * Schreibt einen Bereich (neu geprüft).
	 *
	 * @param string $area  Bereich.
	 * @param mixed  $value Rohwert aus der Datei.
	 * @return list<string> Hinweise.
	 */
	private static function write( string $area, mixed $value ): array {
		switch ( $area ) {
			case 'global':
				\update_option( GlobalStyles::OPTION, GlobalStyles::sanitize( $value ) );
				return array();
			case 'styles':
				BlockStyles::replace( BlockStyles::from_export( $value ) );
				return array();
			case 'icons':
				$icons = CustomIcons::from_export( $value );
				CustomIcons::replace( $icons['icons'] );
				return $icons['errors'];
			case 'roles':
				\update_option( RoleManager::OPTION, RoleManager::sanitize( $value, \array_column( RoleManager::roles(), 'slug' ) ) );
				return array();
			case 'blockCss':
				\update_option( BlockCss::OPTION, BlockCss::sanitize( $value ) );
				return array();
			default:
				\update_option( SettingsPage::OPTION, SettingsPage::sanitize_options( $value ) );
				return array();
		}
	}
}
