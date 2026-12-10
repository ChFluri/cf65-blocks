<?php
/**
 * Plugin Name: cf65 Test i18n
 * Description: Hält die Testinstanz von wp-env bei den deutschen Quelltexten (nur wp-env, nicht im Release-ZIP).
 *
 * Die Testinstanz läuft auf en_US; die E2E-Tests prüfen aber deutsche
 * Beschriftungen. Darum lädt sie die Übersetzungen von cf65 Blocks nur, wenn
 * der Cookie `cf65_e2e_translate` gesetzt ist (tests/e2e/specs/i18n.spec.js).
 * Die Entwicklungsinstanz (Datenbank `wordpress`) bleibt unberührt.
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

if ( ! defined( 'DB_NAME' ) || 'tests-wordpress' !== DB_NAME || isset( $_COOKIE['cf65_e2e_translate'] ) ) {
	return;
}

add_filter(
	'override_load_textdomain',
	static fn ( bool $override, string $domain ): bool => 'cf65-blocks' === $domain ? true : $override,
	10,
	2
);

add_filter(
	'pre_load_script_translations',
	static fn ( $translations, $file, string $handle, string $domain ) => 'cf65-blocks' === $domain ? false : $translations,
	10,
	4
);

