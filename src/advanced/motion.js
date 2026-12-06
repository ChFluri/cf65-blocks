/**
 * Motion Effects (UMSETZPLAN Kap. 4.5) – Spiegel von
 * includes/Advanced/Motion.php. Beide müssen für jede Eingabe dasselbe
 * liefern (tests/fixtures/motion/cases.json).
 *
 * `sanitizeMotion()` normalisiert das Attribut `cf65Motion`,
 * `motionOutput()` liefert Klassen und CSS-Variablen fürs äussere Element.
 */
import { sanitizeLength } from '../security/sanitize';

export const ATTRIBUTE = 'cf65Motion';

export const TYPES = [ 'entrance', 'scroll' ];

export const DEVICES = [ 'desktop', 'tablet', 'mobile' ];

/** Vorlagen fürs Einblenden: Startwerte. */
export const PRESETS = {
	fade: { opacity: 0 },
	'from-bottom': { y: '40px', opacity: 0 },
	'from-top': { y: '-40px', opacity: 0 },
	'from-left': { x: '-40px', opacity: 0 },
	'from-right': { x: '40px', opacity: 0 },
	'zoom-in': { scale: 0.8, opacity: 0 },
	'zoom-out': { scale: 1.2, opacity: 0 },
	rotate: { rotate: -15, opacity: 0 },
	custom: {},
};

export const DEFAULT_PRESET = 'from-bottom';

/** Easing → CSS-Wert. */
export const EASINGS = {
	'ease-out': 'ease-out',
	ease: 'ease',
	'ease-in': 'ease-in',
	'ease-in-out': 'ease-in-out',
	linear: 'linear',
	back: 'cubic-bezier(.34,1.56,.64,1)',
};

export const MODES = [ 'in', 'out', 'in-out' ];

export const DEFAULT_DURATION = 600;

/** Zahlen-Felder: Name → [min, max, ganzzahlig]. */
export const NUMBERS = {
	scale: [ 0, 3, false ],
	rotate: [ -360, 360, false ],
	opacity: [ 0, 1, false ],
	duration: [ 100, 5000, true ],
	delay: [ 0, 5000, true ],
	scrollX: [ -500, 500, true ],
	scrollY: [ -500, 500, true ],
	scrollRotate: [ -360, 360, true ],
	scrollScaleValue: [ 0.1, 3, false ],
	scrollBlurValue: [ 1, 50, true ],
};

const FIELDS = {
	entrance: [
		'preset',
		'x',
		'y',
		'scale',
		'rotate',
		'opacity',
		'duration',
		'delay',
		'easing',
	],
	scroll: [
		'scrollX',
		'scrollY',
		'scrollRotate',
		'scrollOpacity',
		'scrollScale',
		'scrollScaleValue',
		'scrollBlur',
		'scrollBlurValue',
	],
};

const has = ( object, key ) =>
	Object.prototype.hasOwnProperty.call( object, key );

/**
 * @param {unknown} value Wert.
 * @return {boolean} Endliche Zahl.
 */
const isNumber = ( value ) =>
	typeof value === 'number' && Number.isFinite( value );

/**
 * PHP rundet halbe Werte von null weg (`round()`), JS `Math.round()` nach oben.
 *
 * @param {number} value Zahl.
 * @return {number} Gerundet wie PHP.
 */
const phpRound = ( value ) =>
	value < 0 ? -Math.round( -value ) : Math.round( value );

/**
 * Zahl für CSS: höchstens drei Nachkommastellen, ohne Nullen am Ende.
 *
 * @param {unknown} value Zahl.
 * @return {string} Text.
 */
export function formatNumber( value ) {
	const text = String(
		Number( ( isNumber( value ) ? value : 0 ).toFixed( 3 ) )
	);
	return text === '-0' ? '0' : text;
}

/**
 * @param {string}  name  Feldname.
 * @param {unknown} value Rohwert.
 * @return {string|number|null} Bereinigt oder null.
 */
function sanitizeField( name, value ) {
	if ( has( NUMBERS, name ) ) {
		if ( ! isNumber( value ) ) {
			return null;
		}
		const [ min, max, integer ] = NUMBERS[ name ];
		const number = Math.max( min, Math.min( max, value ) );
		return integer ? phpRound( number ) : number;
	}
	switch ( name ) {
		case 'preset':
			return typeof value === 'string' && has( PRESETS, value )
				? value
				: null;
		case 'easing':
			return typeof value === 'string' && has( EASINGS, value )
				? value
				: null;
		case 'x':
		case 'y':
			return sanitizeLength( value );
		case 'scrollOpacity':
		case 'scrollScale':
		case 'scrollBlur':
			return MODES.includes( value ) ? value : null;
		default:
			return null;
	}
}

/**
 * Normalisiert das Attribut. Unbekannte oder ungültige Felder entfallen.
 *
 * @param {unknown} value Rohwert.
 * @return {Object|null} Bereinigt oder null (entfernen).
 */
export function sanitizeMotion( value ) {
	if ( ! value || typeof value !== 'object' || Array.isArray( value ) ) {
		return null;
	}
	const { type } = value;
	if ( ! TYPES.includes( type ) ) {
		return null;
	}
	const clean = { type };
	for ( const name of FIELDS[ type ] ) {
		if ( ! has( value, name ) ) {
			continue;
		}
		const item = sanitizeField( name, value[ name ] );
		if ( item !== null ) {
			clean[ name ] = item;
		}
	}
	if ( Array.isArray( value.off ) ) {
		const off = DEVICES.filter( ( device ) =>
			value.off.includes( device )
		);
		if ( off.length === DEVICES.length ) {
			return null;
		}
		if ( off.length ) {
			clean.off = off;
		}
	}
	return clean;
}

/**
 * @param {Object} motion Normalisiert.
 * @return {Array<[string, string]>} Variablen fürs Einblenden.
 */
function entranceVars( motion ) {
	const preset = motion.preset ?? DEFAULT_PRESET;
	const start =
		preset === 'custom'
			? {
					x: motion.x,
					y: motion.y,
					scale: motion.scale,
					rotate: motion.rotate,
					opacity: motion.opacity ?? 0,
				}
			: PRESETS[ preset ];
	const vars = [];
	if ( typeof start.x === 'string' && start.x !== '0' ) {
		vars.push( [ '--cf65-m-x', start.x ] );
	}
	if ( typeof start.y === 'string' && start.y !== '0' ) {
		vars.push( [ '--cf65-m-y', start.y ] );
	}
	if ( isNumber( start.scale ) && start.scale !== 1 ) {
		vars.push( [ '--cf65-m-scale', formatNumber( start.scale ) ] );
	}
	if ( isNumber( start.rotate ) && start.rotate !== 0 ) {
		vars.push( [
			'--cf65-m-rotate',
			`${ formatNumber( start.rotate ) }deg`,
		] );
	}
	if ( isNumber( start.opacity ) && start.opacity !== 1 ) {
		vars.push( [ '--cf65-m-opacity', formatNumber( start.opacity ) ] );
	}
	if ( isNumber( motion.duration ) && motion.duration !== DEFAULT_DURATION ) {
		vars.push( [ '--cf65-m-duration', `${ motion.duration }ms` ] );
	}
	if ( isNumber( motion.delay ) && motion.delay > 0 ) {
		vars.push( [ '--cf65-m-delay', `${ motion.delay }ms` ] );
	}
	const easing = motion.easing ?? 'ease-out';
	if ( easing !== 'ease-out' ) {
		vars.push( [ '--cf65-m-easing', EASINGS[ easing ] ] );
	}
	return vars;
}

/**
 * @param {Object} motion Normalisiert.
 * @return {Array<[string, string]>|null} Variablen fürs Scrollen.
 */
function scrollVars( motion ) {
	const names = [];
	const vars = [];
	const x = motion.scrollX ?? 0;
	const y = motion.scrollY ?? 0;
	if ( x !== 0 || y !== 0 ) {
		names.push( 'cf65-ms-move' );
		if ( x !== 0 ) {
			vars.push( [ '--cf65-s-x0', `${ x }px` ] );
			vars.push( [ '--cf65-s-x1', `${ -x }px` ] );
		}
		if ( y !== 0 ) {
			vars.push( [ '--cf65-s-y0', `${ y }px` ] );
			vars.push( [ '--cf65-s-y1', `${ -y }px` ] );
		}
	}
	const rotate = motion.scrollRotate ?? 0;
	if ( rotate !== 0 ) {
		names.push( 'cf65-ms-rotate' );
		vars.push( [ '--cf65-s-r0', `${ -rotate }deg` ] );
		vars.push( [ '--cf65-s-r1', `${ rotate }deg` ] );
	}
	if ( motion.scrollOpacity ) {
		names.push( `cf65-ms-fade-${ motion.scrollOpacity }` );
	}
	if ( motion.scrollScale ) {
		names.push( `cf65-ms-scale-${ motion.scrollScale }` );
		vars.push( [
			'--cf65-s-scale',
			formatNumber( motion.scrollScaleValue ?? 0.8 ),
		] );
	}
	if ( motion.scrollBlur ) {
		names.push( `cf65-ms-blur-${ motion.scrollBlur }` );
		vars.push( [ '--cf65-s-blur', `${ motion.scrollBlurValue ?? 8 }px` ] );
	}
	if ( ! names.length ) {
		return null;
	}
	return [ [ '--cf65-s-anim', names.join( ',' ) ], ...vars ];
}

/**
 * Klassen und Inline-Variablen für das äussere Element.
 *
 * @param {unknown} value Rohwert des Attributs.
 * @return {{classes: string[], style: string, vars: Object<string,string>}|null} Ausgabe oder null.
 */
export function motionOutput( value ) {
	const motion = sanitizeMotion( value );
	if ( ! motion ) {
		return null;
	}
	let vars;
	let classes;
	if ( motion.type === 'entrance' ) {
		vars = entranceVars( motion );
		classes = [ 'cf65-motion-in' ];
	} else {
		vars = scrollVars( motion );
		if ( ! vars ) {
			return null;
		}
		classes = [ 'cf65-motion-scroll' ];
	}
	for ( const device of motion.off ?? [] ) {
		classes.push( `cf65-motion-off-${ device }` );
	}
	return {
		classes,
		style: vars
			.map( ( [ name, css ] ) => `${ name }:${ css }` )
			.join( ';' ),
		vars: Object.fromEntries( vars ),
	};
}

/**
 * Klassen und Variablen der Vorschau (ohne Abschalten pro Gerät).
 *
 * @param {unknown} value Attribut `cf65Motion`.
 * @return {{classes: string[], vars: Object}|null} Vorschau.
 */
export function previewOutput( value ) {
	const output = motionOutput( value );
	if ( ! output ) {
		return null;
	}
	const classes = output.classes.includes( 'cf65-motion-in' )
		? [ 'cf65-motion-in', 'is-cf65-in' ]
		: [ 'cf65-motion-scroll', 'cf65-motion-preview' ];
	return { classes, vars: output.vars };
}
