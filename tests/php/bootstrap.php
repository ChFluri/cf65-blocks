<?php
/**
 * Bootstrap für Unit-Tests (ohne WordPress, mit Brain Monkey).
 *
 * Integrationstests gegen eine echte WordPress-Instanz laufen als
 * Playwright-E2E über wp-env (tests/e2e).
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

require_once dirname( __DIR__, 2 ) . '/vendor/autoload.php';

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', __DIR__ . '/' );
}

// Konstanten aus cf65-blocks.php (die Hauptdatei wird in Unit-Tests nicht geladen).
foreach (
	array(
		'VERSION'     => '0.0.0-test',
		'PLUGIN_DIR'  => dirname( __DIR__, 2 ),
		'PLUGIN_FILE' => dirname( __DIR__, 2 ) . '/cf65-blocks.php',
	) as $cf65_name => $cf65_value
) {
	if ( ! defined( 'Cf65\\Blocks\\' . $cf65_name ) ) {
		define( 'Cf65\\Blocks\\' . $cf65_name, $cf65_value );
	}
}

require_once dirname( __DIR__, 2 ) . '/includes/Autoloader.php';
\Cf65\Blocks\Autoloader::register( 'Cf65\\Blocks', dirname( __DIR__, 2 ) . '/includes' );

// Minimaler WP_Error (nur, was die Tests brauchen).
if ( ! class_exists( 'WP_Error' ) ) {
	// phpcs:ignore Generic.Files.OneObjectStructurePerFile.MultipleFound, Generic.Classes.DuplicateClassName.Found
	class WP_Error {
		/**
		 * @param string       $code    Code.
		 * @param string       $message Meldung.
		 * @param array<mixed> $data    Daten.
		 */
		public function __construct( private string $code = '', private string $message = '', private array $data = array() ) {}

		public function get_error_code(): string {
			return $this->code;
		}

		public function get_error_message(): string {
			return $this->message;
		}

		/**
		 * @return array<mixed>
		 */
		public function get_error_data(): array {
			return $this->data;
		}
	}
}
