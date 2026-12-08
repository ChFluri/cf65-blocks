/**
 * Hilfen für die globale Farbpalette.
 */

/** Präfix der CSS-Variablen (GlobalStyles::COLOR_VARIABLE). */
export const COLOR_VARIABLE = '--cf65-color-';

const UMLAUTS = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' };

/**
 * Fester Kurzname einer Farbe, wie ihn GlobalStyles::sanitize() erlaubt.
 *
 * @param {string}   name Anzeigename.
 * @param {string[]} used Schon vergebene Kurznamen.
 * @return {string} Eindeutiger Kurzname.
 */
export function colorSlug( name, used ) {
	const base =
		name
			.toLowerCase()
			.replace( /[äöüß]/g, ( char ) => UMLAUTS[ char ] )
			.replace( /[^a-z0-9]+/g, '-' )
			.slice( 0, 24 )
			.replace( /^-+|-+$/g, '' ) || 'farbe';
	let slug = base;
	for ( let i = 2; used.includes( slug ); i++ ) {
		slug = `${ base }-${ i }`;
	}
	return slug;
}
