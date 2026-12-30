/**
 * Rahmen-Animation – Spiegel von includes/Advanced/BorderAnimation.php
 * (gemeinsame Fälle: tests/fixtures/advanced/border-animation.json).
 */
import { sanitizeColor, sanitizeLength } from '../security/sanitize';

export const ATTRIBUTE = 'cf65BorderAnimation';

/** Ein Licht, zwei Lichter, ganzer Rahmen als Verlauf. */
export const TYPES = [ 'light', 'double', 'gradient' ];

/** Zahlen-Felder (ganzzahlig). */
export const NUMBERS = {
	width: { min: 1, max: 20, initial: 2, name: '--cf65-ba-w', unit: 'px' },
	length: {
		min: 5,
		max: 100,
		initial: 25,
		name: '--cf65-ba-len',
		unit: '%',
	},
	duration: {
		min: 500,
		max: 30000,
		initial: 4000,
		name: '--cf65-ba-dur',
		unit: 'ms',
	},
	glow: { min: 0, max: 60, initial: 8, name: '--cf65-ba-glow', unit: 'px' },
};

const COLORS = { color: '--cf65-ba-c1', color2: '--cf65-ba-c2' };

const BORDER_STYLES = [ 'solid', 'dashed', 'dotted', 'double' ];

/** Positive Länge; Prozent ist als Rahmenbreite ungültig. */
const BORDER_WIDTH = /^(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)(?:px|em|rem|vw|vh)$/;

/**
 * Normalisiert das Attribut.
 *
 * @param {unknown} value Rohwert.
 * @return {Object|null} Bereinigt oder null (entfernen).
 */
export function sanitizeBorderAnimation( value ) {
	if ( ! value || ! TYPES.includes( value.type ) ) {
		return null;
	}
	const clean = { type: value.type };
	for ( const field of Object.keys( COLORS ) ) {
		const color = sanitizeColor( value[ field ] );
		if ( color !== null ) {
			clean[ field ] = color;
		}
	}
	for ( const [ field, { min, max } ] of Object.entries( NUMBERS ) ) {
		if ( Number.isFinite( value[ field ] ) ) {
			clean[ field ] = Math.round(
				Math.max( min, Math.min( max, value[ field ] ) )
			);
		}
	}
	for ( const flag of [ 'reverse', 'hover' ] ) {
		if ( value[ flag ] === true ) {
			clean[ flag ] = true;
		}
	}
	return clean;
}

/**
 * Breite des normalen Rahmens: Das Licht läuft auf ihm statt daneben.
 *
 * @param {Object} attributes Attribute des Blocks.
 * @return {string|null} Breite oder null.
 */
function borderWidth( attributes ) {
	const { styleBorderStyle, styleBorderWidth } = attributes;
	const width = sanitizeLength( styleBorderWidth );
	return BORDER_STYLES.includes( styleBorderStyle ) &&
		width !== null &&
		BORDER_WIDTH.test( width )
		? width
		: null;
}

/**
 * Klassen und Inline-Variablen (nur Abweichungen von den CSS-Standards).
 *
 * @param {Object} attributes Attribute des Blocks.
 * @return {{classes: string[], style: string, vars: Object<string, string>}|null} Ausgabe oder null.
 */
export function borderAnimationOutput( attributes ) {
	const animation = sanitizeBorderAnimation( attributes[ ATTRIBUTE ] );
	if ( ! animation ) {
		return null;
	}
	const classes = [ 'cf65-border-anim', `is-type-${ animation.type }` ];
	if ( animation.reverse ) {
		classes.push( 'is-reverse' );
	}
	if ( animation.hover ) {
		classes.push( 'is-hover' );
	}
	const vars = [];
	for ( const [ field, name ] of Object.entries( COLORS ) ) {
		if ( animation[ field ] ) {
			vars.push( [ name, animation[ field ] ] );
		}
	}
	for ( const [ field, { initial, name, unit } ] of Object.entries(
		NUMBERS
	) ) {
		const number = animation[ field ];
		if ( number !== undefined && number !== initial ) {
			vars.push( [ name, `${ number }${ unit }` ] );
		}
	}
	const border = borderWidth( attributes );
	if ( border ) {
		vars.push( [ '--cf65-ba-border', border ] );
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
 * Licht-Element (Editor).
 *
 * @param {Object} props
 * @param {Object} props.attributes Attribute des Blocks.
 * @return {Element|null} Element.
 */
export function BorderAnimationMarkup( { attributes } ) {
	const output = borderAnimationOutput( attributes );
	return output ? (
		<span
			className={ output.classes.join( ' ' ) }
			style={ output.vars }
			aria-hidden="true"
		/>
	) : null;
}
