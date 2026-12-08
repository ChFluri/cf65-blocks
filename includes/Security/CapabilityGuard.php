<?php
/**
 * Rechteprüfung für einzelne Block-Attribute (UMSETZPLAN Kap. 7.2).
 *
 * Blöcke deklarieren in `supports.cf65.capabilities` Attribute, die nur
 * Benutzer mit einer bestimmten Berechtigung setzen dürfen, z. B.
 * `{ "customCss": "unfiltered_html" }`. Fehlt die Berechtigung, gilt beim
 * Speichern der bisher gespeicherte Wert; gibt es keinen, wird das Attribut
 * entfernt – serverseitig, unabhängig vom Editor.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Security;

/**
 * Setzt Attribute zurück, für die dem aktuellen Benutzer die Berechtigung fehlt.
 */
final class CapabilityGuard {

	/**
	 * Konstruktor.
	 *
	 * @param \Closure|null $can Prüft eine Berechtigung (Standard: current_user_can).
	 */
	public function __construct( private readonly ?\Closure $can = null ) {}

	/**
	 * Filtert Attribute nach `supports.cf65.capabilities`.
	 *
	 * @param array<string, mixed> $attributes   Attribute.
	 * @param array<mixed>         $capabilities Map Attribut → Berechtigung.
	 * @param \Closure|null        $stored       Liefert die bisher gespeicherten Attribute
	 *                                           desselben Blocks (nur bei Bedarf aufgerufen).
	 * @return array<string, mixed> Gefilterte Attribute.
	 */
	public function filter( array $attributes, array $capabilities, ?\Closure $stored = null ): array {
		foreach ( $capabilities as $attr => $capability ) {
			if ( ! \is_string( $attr ) ) {
				continue;
			}
			// Ungültige Deklaration → wie fehlende Berechtigung.
			if ( \is_string( $capability ) && '' !== $capability && $this->can( $capability ) ) {
				continue;
			}
			// Immer den gespeicherten Wert nehmen statt zu vergleichen: kses
			// verändert Attribute beim Speichern (`>` → `&gt;`).
			$previous = null !== $stored ? $stored() : array();
			if ( \is_array( $previous ) && \array_key_exists( $attr, $previous ) ) {
				$attributes[ $attr ] = $previous[ $attr ];
			} else {
				unset( $attributes[ $attr ] );
			}
		}
		return $attributes;
	}

	/**
	 * Berechtigung des aktuellen Benutzers.
	 *
	 * @param string $capability Berechtigung.
	 */
	private function can( string $capability ): bool {
		return null !== $this->can ? (bool) ( $this->can )( $capability ) : \current_user_can( $capability );
	}
}
