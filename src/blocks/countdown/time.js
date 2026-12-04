/**
 * Restzeit zerlegen und formatieren (Spiegel von CountdownRenderer).
 */

/** Einheiten in Reihenfolge mit ihrer Länge in Sekunden. */
export const UNITS = { days: 86400, hours: 3600, minutes: 60, seconds: 1 };

const ATTRIBUTE = {
	days: 'showDays',
	hours: 'showHours',
	minutes: 'showMinutes',
	seconds: 'showSeconds',
};

/**
 * @param {Object} attributes Attribute des Blocks.
 * @return {string[]} Angezeigte Einheiten (mindestens eine; sonst alle).
 */
export function activeUnits( attributes ) {
	const units = Object.keys( UNITS ).filter(
		( unit ) => attributes[ ATTRIBUTE[ unit ] ] !== false
	);
	return units.length ? units : Object.keys( UNITS );
}

/**
 * Die grösste Einheit nimmt auf, was fehlende grössere nicht zeigen.
 *
 * @param {number}   remaining Restzeit in Sekunden.
 * @param {string[]} units     Einheiten.
 * @return {Object<string, number>} Wert je Einheit.
 */
export function split( remaining, units ) {
	let rest = Math.max( 0, Math.floor( Number( remaining ) || 0 ) );
	const parts = {};
	for ( const [ unit, seconds ] of Object.entries( UNITS ) ) {
		if ( units.includes( unit ) ) {
			parts[ unit ] = Math.floor( rest / seconds );
			rest -= parts[ unit ] * seconds;
		}
	}
	return parts;
}

/**
 * @param {string} unit  Einheit.
 * @param {number} value Wert.
 * @return {string} Tage ohne, alle anderen mit führender Null.
 */
export function pad( unit, value ) {
	return unit === 'days'
		? String( value )
		: String( value ).padStart( 2, '0' );
}

/**
 * @param {number} target Zielzeitpunkt (ms).
 * @param {number} now    Jetzt (ms).
 * @return {number} Restzeit in ganzen Sekunden (aufgerundet, mindestens 0).
 */
export function remainingSeconds( target, now ) {
	return Math.max( 0, Math.ceil( ( target - now ) / 1000 ) );
}
