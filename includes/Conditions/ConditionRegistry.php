<?php
/**
 * Code-registrierte Bedingungen (UMSETZPLAN Kap. 4.6, Entscheid E3).
 *
 * Statt PHP aus dem Editor auszuführen, registrieren Theme oder Plugin eigene
 * Bedingungen in PHP; im Editor sind sie nur auswählbar:
 *
 *     add_action( 'cf65_blocks/conditions/register', function ( $conditions ) {
 *         $conditions->register(
 *             'theme/mitglied',
 *             __( 'Mitglied mit aktivem Abo', 'theme' ),
 *             fn ( array $context ): bool => theme_has_active_subscription()
 *         );
 *     } );
 *
 * Der Callback erhält den Kontext (`postId`, `postType`) und gibt true/false
 * zurück. Eine Ausnahme im Callback blendet den Block aus.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Conditions;

/**
 * Verzeichnis der eigenen Bedingungen (lädt einmal pro Request).
 */
final class ConditionRegistry {

	private const ID_PATTERN = '/^[a-z][a-z0-9_\/-]{0,63}$/D';

	/**
	 * Bedingungen nach ID.
	 *
	 * @var array<string, array{label: string, callback: callable}>
	 */
	private array $conditions = array();

	/**
	 * Ob die Registrierung bereits ausgelöst wurde.
	 *
	 * @var bool
	 */
	private bool $loaded = false;

	/**
	 * Registriert eine Bedingung.
	 *
	 * @param string   $id       Kennung, z. B. `theme/mitglied` (a–z, 0–9, `_`, `-`, `/`).
	 * @param string   $label    Anzeigename im Editor.
	 * @param callable $callback fn( array $context ): bool.
	 * @return bool Ob registriert (false bei ungültiger oder doppelter ID).
	 */
	public function register( string $id, string $label, callable $callback ): bool {
		if ( 1 !== \preg_match( self::ID_PATTERN, $id ) || isset( $this->conditions[ $id ] ) ) {
			return false;
		}
		$this->conditions[ $id ] = array(
			'label'    => '' !== \trim( $label ) ? \trim( $label ) : $id,
			'callback' => $callback,
		);
		return true;
	}

	/**
	 * Alle Bedingungen als Liste für den Editor.
	 *
	 * @return list<array{value: string, label: string}>
	 */
	public function options(): array {
		$this->load();
		$list = array();
		foreach ( $this->conditions as $id => $condition ) {
			$list[] = array(
				'value' => $id,
				'label' => $condition['label'],
			);
		}
		return $list;
	}

	/**
	 * Wertet eine Bedingung aus.
	 *
	 * @param string               $id      Kennung.
	 * @param array<string, mixed> $context Kontext.
	 * @return bool|null Null = nicht registriert oder Fehler im Callback.
	 */
	public function evaluate( string $id, array $context ): ?bool {
		$this->load();
		$condition = $this->conditions[ $id ] ?? null;
		if ( null === $condition ) {
			return null;
		}
		try {
			return true === ( $condition['callback'] )( $context );
		} catch ( \Throwable $error ) {
			if ( \defined( 'WP_DEBUG' ) && \WP_DEBUG ) {
				// phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log -- Nur mit WP_DEBUG, Hinweis für Entwickler.
				\error_log( \sprintf( 'cf65 Blocks: Bedingung "%s" fehlgeschlagen: %s', $id, $error->getMessage() ) );
			}
			return null;
		}
	}

	/**
	 * Löst die Registrierung einmal aus.
	 */
	private function load(): void {
		if ( $this->loaded ) {
			return;
		}
		$this->loaded = true;

		/**
		 * Eigene Bedingungen registrieren.
		 *
		 * @param ConditionRegistry $registry Verzeichnis.
		 */
		\do_action( 'cf65_blocks/conditions/register', $this );
	}
}
