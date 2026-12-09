/**
 * Hilfen für Block-CSS und Import/Export (SettingsTransfer.php, BlockCss.php).
 */

export const FORMAT = 'cf65-blocks-settings';

export const FORMAT_VERSION = 1;

/**
 * @param {string} name Blockname (`cf65/heading`).
 * @return {string} Selektor des Blocktyps (wie `BlockCss::scope()`).
 */
export function blockScope( name ) {
	return `.wp-block-${ name.replace( '/', '-' ) }`;
}

/**
 * Setzt das CSS eines Blocktyps; leere Einträge entfallen.
 *
 * @param {Object} config CSS pro Blockname.
 * @param {string} name   Blockname.
 * @param {string} css    Eingabe.
 * @return {Object} Neue Liste.
 */
export function setBlockCss( config, name, css ) {
	const next = { ...( config ?? {} ) };
	if ( css.trim() ) {
		next[ name ] = css;
	} else {
		delete next[ name ];
	}
	return next;
}

/**
 * @param {Date} date Zeitpunkt.
 * @return {string} Dateiname des Exports.
 */
export function exportFileName( date ) {
	const pad = ( value ) => String( value ).padStart( 2, '0' );
	return `cf65-blocks-einstellungen-${ date.getFullYear() }-${ pad(
		date.getMonth() + 1
	) }-${ pad( date.getDate() ) }.json`;
}

/**
 * Liest eine Exportdatei (Vorprüfung; geprüft wird auf dem Server).
 *
 * @param {string}   text  Inhalt.
 * @param {string[]} known Bekannte Bereiche (Reihenfolge).
 * @return {{file: Object, areas: string[]}|{error: string}} Datei und
 * enthaltene Bereiche oder Fehler (`json`, `format`, `version`, `empty`).
 */
export function readExport( text, known ) {
	let file;
	try {
		file = JSON.parse( text );
	} catch {
		return { error: 'json' };
	}
	if (
		! file ||
		file.format !== FORMAT ||
		typeof file.areas !== 'object' ||
		file.areas === null ||
		Array.isArray( file.areas )
	) {
		return { error: 'format' };
	}
	if ( ! Number.isInteger( file.version ) || file.version > FORMAT_VERSION ) {
		return { error: 'version' };
	}
	const areas = known.filter( ( area ) => Object.hasOwn( file.areas, area ) );
	return areas.length ? { file, areas } : { error: 'empty' };
}
