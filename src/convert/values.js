/**
 * Werte aus Stackable-Attributen in cf65-Werte umrechnen.
 *
 * Stackable speichert Zahlen ohne Einheit (die Einheit steht in einem
 * eigenen Attribut, Standard meist px) und Design-Werte als
 * `var(--stk--preset--…, <Wert>)`. Ohne Stackable gibt es diese Variablen
 * nicht mehr, darum gilt dann der Wert nach dem Komma. Variablen des Themes
 * bleiben erhalten, damit Änderungen an der Theme-Palette weiter wirken.
 */
import { sanitizeColor, sanitizeLength } from '../security/sanitize';

export const DEVICES = [ 'desktop', 'tablet', 'mobile' ];
export const SIDES = [ 'top', 'right', 'bottom', 'left' ];

const SUFFIX = { desktop: '', tablet: 'Tablet', mobile: 'Mobile' };
const VARIABLE = /^var\(\s*(--[a-z0-9-]+)\s*(?:,\s*(.+))?\)$/i;

/**
 * @param {unknown} value Rohwert.
 * @return {boolean} true für „nicht gesetzt“.
 */
export const isEmpty = ( value ) =>
	value === undefined ||
	value === null ||
	value === '' ||
	value === false ||
	( typeof value === 'object' && Object.values( value ).every( isEmpty ) );

/**
 * Löst `var(--name, Ersatz)` auf.
 *
 * @param {unknown} value Rohwert.
 * @return {unknown} Wert ohne Ersatzwert in der Variable.
 */
function resolve( value ) {
	const text = typeof value === 'string' ? value.trim() : value;
	const match = typeof text === 'string' ? VARIABLE.exec( text ) : null;
	if ( ! match ) {
		return text;
	}
	return match[ 1 ].startsWith( '--stk' )
		? resolve( match[ 2 ] )
		: `var(${ match[ 1 ] })`;
}

/**
 * @param {unknown} value  Zahl, Zahl als Text oder Länge.
 * @param {string}  [unit] Einheit für Zahlen.
 * @return {string|undefined} Länge.
 */
export function length( value, unit = 'px' ) {
	const raw = resolve( value );
	if ( isEmpty( raw ) ) {
		return undefined;
	}
	const number = Number( raw );
	if ( Number.isFinite( number ) ) {
		const rounded = Math.round( number * 1000 ) / 1000;
		return rounded === 0 ? '0' : `${ rounded }${ unit || 'px' }`;
	}
	return sanitizeLength( raw ) ?? undefined;
}

/**
 * @param {unknown} value Farbwert.
 * @return {string|undefined} Farbe.
 */
export function color( value ) {
	return sanitizeColor( resolve( value ) ) ?? undefined;
}

/**
 * Name eines Attributs für ein Gerät: `blockMargin` → `blockMarginTablet`.
 *
 * @param {string} key    Attribut.
 * @param {string} device Gerät.
 * @return {string} Attributname.
 */
export const deviceKey = ( key, device ) => key + SUFFIX[ device ];

/**
 * Entfernt leere Geräte.
 *
 * @param {Object} values Werte pro Gerät.
 * @return {Object|undefined} Werte oder undefined.
 */
export function responsive( values ) {
	const entries = DEVICES.filter(
		( device ) => values[ device ] !== undefined
	).map( ( device ) => [ device, values[ device ] ] );
	return entries.length ? Object.fromEntries( entries ) : undefined;
}

/**
 * Addiert zwei Längen mit gleicher Einheit.
 *
 * @param {string|undefined} a Länge.
 * @param {string|undefined} b Länge.
 * @return {string|undefined} Summe; bei verschiedenen Einheiten `calc()`.
 */
export function add( a, b ) {
	if ( ! a || a === '0' ) {
		return b ?? a;
	}
	if ( ! b || b === '0' ) {
		return a;
	}
	const [ x, y ] = [ a, b ].map( ( value ) =>
		/^(-?[0-9.]+)([a-z%]+)$/.exec( value )
	);
	if ( x && y && x[ 2 ] === y[ 2 ] ) {
		return length( Number( x[ 1 ] ) + Number( y[ 1 ] ), x[ 2 ] );
	}
	return `calc(${ a } + ${ b })`;
}

/**
 * @param {string} value Länge.
 * @return {string} Länge mit umgekehrtem Vorzeichen.
 */
export const negative = ( value ) => {
	if ( value === '0' ) {
		return value;
	}
	return value.startsWith( '-' ) ? value.slice( 1 ) : `-${ value }`;
};

/**
 * @param {string|undefined} value Wert.
 * @return {boolean} Ob ein Längen-Attribut den Wert speichern kann.
 */
export const isPlain = ( value ) =>
	value === undefined || sanitizeLength( value ) !== null;
