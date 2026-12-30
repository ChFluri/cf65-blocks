<?php
/**
 * Sichtbarkeit: Block pro Gerät ausblenden (Attribut `cf65Hide`, Liste aus
 * `desktop`, `tablet`, `mobile`). Reines CSS über Klassen am äusseren
 * Element; der Inhalt bleibt im HTML. Wer ihn gar nicht ausgeben will, nutzt
 * die bedingte Anzeige. Spiegel: src/advanced/visibility.js.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Advanced;

/**
 * Prüfung und Klassen.
 */
final class Visibility {

	public const ATTRIBUTE = 'cf65Hide';

	/**
	 * Nur bekannte Geräte, ohne Doppelte, in fester Reihenfolge.
	 *
	 * @param mixed $value Rohwert.
	 * @return list<string>|null Null = entfernen.
	 */
	public static function sanitize( mixed $value ): ?array {
		if ( ! \is_array( $value ) ) {
			return null;
		}
		$devices = \array_values( \array_filter( Motion::DEVICES, static fn ( string $device ): bool => \in_array( $device, $value, true ) ) );
		return array() === $devices ? null : $devices;
	}

	/**
	 * Klassen für das äussere Element.
	 *
	 * @param mixed $value Rohwert des Attributs.
	 * @return list<string>
	 */
	public static function classes( mixed $value ): array {
		return \array_map( static fn ( string $device ): string => 'cf65-hide-' . $device, self::sanitize( $value ) ?? array() );
	}
}
