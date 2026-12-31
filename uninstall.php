<?php
/**
 * Aufräumen bei Deinstallation.
 *
 * Entfernt nur Plugin-Optionen und Transients mit dem Präfix `cf65_blocks_`
 * sowie den CSS-Cache und die Sicherungen der Umwandlung (Post-Meta
 * `_cf65_blocks_css`, `_cf65_blocks_convert_backup`). Block-Inhalte in
 * Beiträgen bleiben erhalten (siehe Umsetzplan Kap. 2.2). In einem Netzwerk
 * (Multisite) gilt das für jede Seite.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

/**
 * Entfernt die Daten der aktuellen Seite.
 */
function cf65_blocks_uninstall_site(): void {
	global $wpdb;

	// phpcs:ignore WordPress.DB.DirectDatabaseQuery -- Einmalige Bereinigung, kein Cache nötig.
	$options = $wpdb->get_col(
		$wpdb->prepare( "SELECT option_name FROM {$wpdb->options} WHERE option_name LIKE %s", $wpdb->esc_like( 'cf65_blocks_' ) . '%' )
	);

	foreach ( $options as $option ) {
		delete_option( $option );
	}

	// phpcs:ignore WordPress.DB.DirectDatabaseQuery -- Einmalige Bereinigung, kein Cache nötig.
	$wpdb->query(
		$wpdb->prepare(
			"DELETE FROM {$wpdb->options} WHERE option_name LIKE %s OR option_name LIKE %s",
			$wpdb->esc_like( '_transient_cf65_blocks_' ) . '%',
			$wpdb->esc_like( '_transient_timeout_cf65_blocks_' ) . '%'
		)
	);

	// CSS-Cache aller Beiträge (wird bei Bedarf neu berechnet).
	delete_post_meta_by_key( '_cf65_blocks_css' );

	// Sicherungen der Sammelumwandlung.
	delete_post_meta_by_key( '_cf65_blocks_convert_backup' );
}

if ( is_multisite() ) {
	$cf65_blocks_sites = get_sites(
		array(
			'fields' => 'ids',
			'number' => 0,
		)
	);
	foreach ( $cf65_blocks_sites as $cf65_blocks_site_id ) {
		switch_to_blog( (int) $cf65_blocks_site_id );
		cf65_blocks_uninstall_site();
		restore_current_blog();
	}
} else {
	cf65_blocks_uninstall_site();
}
