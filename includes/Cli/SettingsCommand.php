<?php
/**
 * WP-CLI: Einstellungen exportieren und importieren (UMSETZPLAN E20, 9B).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Cli;

use Cf65\Blocks\Settings\SettingsTransfer;

/**
 * Exportiert und importiert die Einstellungen von cf65 Blocks.
 */
final class SettingsCommand {

	/**
	 * Exportiert die Einstellungen als JSON.
	 *
	 * ## OPTIONS
	 *
	 * [<file>]
	 * : Zieldatei. Ohne Angabe wird auf die Standardausgabe geschrieben.
	 *
	 * [--areas=<areas>]
	 * : Bereiche, mit Komma getrennt: global, styles, icons, roles, blockCss, options. Standard: alle.
	 *
	 * ## EXAMPLES
	 *
	 *     wp cf65 settings export cf65-settings.json
	 *     wp cf65 settings export --areas=global,styles > design.json
	 *
	 * @param array<int, string>    $args       Positionsargumente.
	 * @param array<string, string> $assoc_args Optionen.
	 */
	public function export( array $args, array $assoc_args ): void {
		$areas = $this->areas( $assoc_args );
		$json  = \wp_json_encode( SettingsTransfer::export( $areas ), JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );
		if ( false === $json ) {
			\WP_CLI::error( 'Die Einstellungen liessen sich nicht als JSON schreiben.' );
		}
		$file = $args[0] ?? null;
		if ( null === $file || '-' === $file ) {
			\WP_CLI::line( $json );
			return;
		}
		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- WP-CLI schreibt eine lokale Datei.
		if ( false === \file_put_contents( $file, $json . "\n" ) ) {
			\WP_CLI::error( \sprintf( 'Datei „%s“ liess sich nicht schreiben.', $file ) );
		}
		\WP_CLI::success( \sprintf( 'Exportiert: %s → %s', \implode( ', ', $areas ), $file ) );
	}

	/**
	 * Importiert Einstellungen aus einer JSON-Datei. Jeder gewählte Bereich,
	 * der in der Datei vorkommt, wird vollständig ersetzt und neu geprüft.
	 *
	 * ## OPTIONS
	 *
	 * <file>
	 * : Datei aus `wp cf65 settings export` oder der Einstellungsseite; `-` liest von der Standardeingabe.
	 *
	 * [--areas=<areas>]
	 * : Bereiche, mit Komma getrennt: global, styles, icons, roles, blockCss, options. Standard: alle in der Datei.
	 *
	 * [--yes]
	 * : Ohne Rückfrage ersetzen.
	 *
	 * ## EXAMPLES
	 *
	 *     wp cf65 settings import cf65-settings.json --yes
	 *     wp cf65 settings import design.json --areas=global
	 *
	 * @param array<int, string>    $args       Positionsargumente.
	 * @param array<string, string> $assoc_args Optionen.
	 */
	public function import( array $args, array $assoc_args ): void {
		$file = $args[0];
		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- WP-CLI liest eine lokale Datei.
		$json = '-' === $file ? \stream_get_contents( STDIN ) : ( \is_readable( $file ) ? \file_get_contents( $file ) : false );
		if ( ! \is_string( $json ) ) {
			\WP_CLI::error( \sprintf( 'Datei „%s“ liess sich nicht lesen.', $file ) );
		}
		if ( \strlen( $json ) > SettingsTransfer::MAX_BYTES ) {
			\WP_CLI::error( 'Die Datei ist zu gross.' );
		}
		$data    = \json_decode( $json, true );
		$present = SettingsTransfer::check( $data );
		if ( \is_string( $present ) ) {
			\WP_CLI::error( $present );
		}
		$areas = \array_values( \array_intersect( $this->areas( $assoc_args ), $present ) );
		if ( array() === $areas ) {
			\WP_CLI::error( 'Die Datei enthält keinen der gewählten Bereiche.' );
		}
		\WP_CLI::confirm( \sprintf( 'Diese Bereiche werden ersetzt: %s. Fortfahren?', \implode( ', ', $areas ) ), $assoc_args );

		// Wer WP-CLI ausführen darf, hat Zugriff auf den Server: CSS erlaubt.
		$report = SettingsTransfer::import( $data, $areas, true );
		if ( \is_string( $report ) ) {
			\WP_CLI::error( $report );
		}
		foreach ( $report['messages'] as $message ) {
			\WP_CLI::warning( $message );
		}
		\WP_CLI::success( \sprintf( 'Importiert: %s', \implode( ', ', $report['imported'] ) ) );
	}

	/**
	 * Gewählte Bereiche; unbekannte führen zum Abbruch.
	 *
	 * @param array<string, string> $assoc_args Optionen.
	 * @return list<string>
	 */
	private function areas( array $assoc_args ): array {
		if ( ! isset( $assoc_args['areas'] ) ) {
			return SettingsTransfer::AREAS;
		}
		$wanted  = \array_filter( \array_map( 'trim', \explode( ',', (string) $assoc_args['areas'] ) ) );
		$unknown = \array_diff( $wanted, SettingsTransfer::AREAS );
		if ( array() !== $unknown || array() === $wanted ) {
			\WP_CLI::error( \sprintf( 'Unbekannte Bereiche: %s. Möglich: %s', \implode( ', ', $unknown ), \implode( ', ', SettingsTransfer::AREAS ) ) );
		}
		return SettingsTransfer::areas( $wanted );
	}
}
