/**
 * Sichtbarkeit pro Gerät – Spiegel von includes/Advanced/Visibility.php.
 * Die Klassen setzt nur der Server: Im Editor bleibt der Block sichtbar,
 * damit man ihn bearbeiten kann.
 */
import { DEVICES } from './motion';

export const ATTRIBUTE = 'cf65Hide';

/**
 * @param {unknown} value Rohwert.
 * @return {string[]|null} Bekannte Geräte in fester Reihenfolge oder null.
 */
export function sanitizeHide( value ) {
	if ( ! Array.isArray( value ) ) {
		return null;
	}
	const devices = DEVICES.filter( ( device ) => value.includes( device ) );
	return devices.length ? devices : null;
}
