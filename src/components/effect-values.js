/**
 * Schatten und Filter: Voreinstellungen, Zerlegen und Zusammensetzen.
 */

export const SHADOW_PRESETS = [
	'none',
	'0 1px 3px rgba(0,0,0,.12)',
	'0 4px 12px rgba(0,0,0,.15)',
	'0 12px 32px rgba(0,0,0,.18)',
];
export const CUSTOM_SHADOW = {
	x: '0px',
	y: '6px',
	blur: '20px',
	spread: '0px',
	color: 'rgba(0,0,0,0.2)',
	inset: false,
};

const LAYER =
	/^(inset )?(-?[0-9.]+[a-z]*) (-?[0-9.]+[a-z]*)(?: ([0-9.]+[a-z]*)(?: (-?[0-9.]+[a-z]*))?)? ((?:#|[a-z])[^,()]*(?:\([^()]*\))?)$/;

/**
 * @param {string|undefined} value Geprüfter Schatten.
 * @return {Object|null} Teile wie `CUSTOM_SHADOW`; null ohne Wert oder bei mehreren Lagen.
 */
export function parseShadow( value ) {
	const match = LAYER.exec( value ?? '' );
	return match
		? {
				x: match[ 2 ],
				y: match[ 3 ],
				blur: match[ 4 ] ?? '0px',
				spread: match[ 5 ] ?? '0px',
				color: match[ 6 ],
				inset: !! match[ 1 ],
			}
		: null;
}

/**
 * @param {Object}  parts        Teile wie `CUSTOM_SHADOW`.
 * @param {string}  parts.x
 * @param {string}  parts.y
 * @param {string}  parts.blur
 * @param {string}  parts.spread
 * @param {string}  parts.color
 * @param {boolean} parts.inset
 * @return {string} CSS-Wert.
 */
export const formatShadow = ( { x, y, blur, spread, color, inset } ) =>
	[ inset && 'inset', x, y, blur, spread, color ]
		.filter( Boolean )
		.join( ' ' );

/**
 * @param {Object} parts Teile wie `CUSTOM_SHADOW`.
 * @return {string} CSS-Wert für `text-shadow` (kennt weder Ausdehnung noch `inset`).
 */
export const formatTextShadow = ( parts ) =>
	formatShadow( { ...parts, spread: undefined, inset: false } );

export const FILTER_PRESETS = [
	'none',
	'grayscale(1)',
	'sepia(1)',
	'brightness(1.2)',
	'brightness(.7)',
	'contrast(1.3)',
	'saturate(1.6)',
	'saturate(.5)',
	'blur(3px)',
];

/** Regler in fester Reihenfolge; `neutral` ändert nichts und wird weggelassen. */
export const FILTERS = [
	{ name: 'brightness', neutral: 1, max: 2, step: 0.05, unit: '' },
	{ name: 'contrast', neutral: 1, max: 2, step: 0.05, unit: '' },
	{ name: 'saturate', neutral: 1, max: 3, step: 0.05, unit: '' },
	{ name: 'grayscale', neutral: 0, max: 1, step: 0.05, unit: '' },
	{ name: 'sepia', neutral: 0, max: 1, step: 0.05, unit: '' },
	{ name: 'hue-rotate', neutral: 0, max: 360, step: 5, unit: 'deg' },
	{ name: 'blur', neutral: 0, max: 20, step: 0.5, unit: 'px' },
];

/**
 * @param {string|undefined} value Geprüfter Filter.
 * @return {Object<string, number>} Gesetzte Werte pro Funktion.
 */
export function parseFilter( value ) {
	const values = {};
	for ( const { name, unit } of FILTERS ) {
		const match = new RegExp(
			`(?:^| )${ name }\\((-?[0-9.]+)(%|[a-z]*)\\)`
		).exec( value ?? '' );
		if ( match && ( match[ 2 ] === unit || match[ 2 ] === '%' ) ) {
			values[ name ] =
				Number( match[ 1 ] ) / ( match[ 2 ] === '%' ? 100 : 1 );
		}
	}
	return values;
}

/**
 * @param {Object<string, number|undefined>} values Werte pro Funktion.
 * @return {string} CSS-Wert; ohne Wirkung `brightness(1)`, damit die Auswahl erhalten bleibt.
 */
export const formatFilter = ( values ) =>
	FILTERS.filter(
		( { name, neutral } ) => ( values[ name ] ?? neutral ) !== neutral
	)
		.map( ( { name, unit } ) => `${ name }(${ values[ name ] }${ unit })` )
		.join( ' ' ) || 'brightness(1)';
