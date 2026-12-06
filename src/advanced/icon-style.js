/**
 * Icon-Verläufe und Hintergrundformen – Spiegel von
 * includes/Advanced/IconStyle.php (tests/fixtures/advanced/icon-style.json).
 */
import { sanitizeColor, sanitizeUniqueId } from '../security/sanitize';
import { BLOBS, blobUrl } from './shapes';

export const SHAPES = [ 'circle', 'square', 'rounded', 'blob' ];

export const DEFAULT_ANGLE = 135;

/**
 * @param {unknown} value Rohwert `{ from, to, angle }`.
 * @return {{from: string, to: string, angle?: number}|null} Verlauf oder null.
 */
export function sanitizeGradient( value ) {
	if ( ! value || typeof value !== 'object' || Array.isArray( value ) ) {
		return null;
	}
	const from = sanitizeColor( value.from );
	const to = sanitizeColor( value.to );
	if ( from === null || to === null ) {
		return null;
	}
	const gradient = { from, to };
	if ( typeof value.angle === 'number' && Number.isFinite( value.angle ) ) {
		const angle = Math.max( 0, Math.min( 360, value.angle ) );
		// Wie PHP round(): halbe Werte von null weg (Winkel ≥ 0).
		gradient.angle = Math.round( angle );
	}
	return gradient;
}

/**
 * @param {unknown} value Rohwert.
 * @return {string|null} Formtyp oder null.
 */
export function sanitizeShape( value ) {
	return SHAPES.includes( value ) ? value : null;
}

/**
 * @param {{from: string, to: string, angle?: number}} gradient Verlauf.
 * @return {string} CSS `linear-gradient(…)`.
 */
export function cssGradient( gradient ) {
	return `linear-gradient(${ gradient.angle ?? DEFAULT_ANGLE }deg,${
		gradient.from
	},${ gradient.to })`;
}

/**
 * @param {number} value Wert.
 * @return {string} Prozent mit höchstens zwei Nachkommastellen.
 */
function percent( value ) {
	const text = String( Number( value.toFixed( 2 ) ) );
	return `${ text === '-0' ? '0' : text }%`;
}

/**
 * Start- und Endpunkt (Prozent) für einen Winkel wie bei CSS.
 *
 * @param {number} angle Winkel in Grad.
 * @return {string[]} [x1, y1, x2, y2].
 */
export function gradientLine( angle ) {
	const radians = ( angle * Math.PI ) / 180;
	const dx = Math.sin( radians ) * 50;
	const dy = -Math.cos( radians ) * 50;
	return [ 50 - dx, 50 - dy, 50 + dx, 50 + dy ].map( percent );
}

/**
 * Klassen, Variablen und Verlaufsdaten für den Icon-Block.
 *
 * @param {Object} attributes Attribute.
 * @return {{classes: string[], style: string, vars: Object, iconGradient: Object|null}} Ausgabe.
 */
export function iconStyleOutput( attributes ) {
	const classes = [];
	const vars = [];
	let iconGradient = null;

	const id = sanitizeUniqueId( attributes?.uniqueId );
	const icon = sanitizeGradient( attributes?.iconGradient );
	if ( icon && id ) {
		classes.push( 'has-icon-gradient' );
		vars.push( [ '--cf65-icon-paint', `url(#cf65-ig-${ id })` ] );
		const [ x1, y1, x2, y2 ] = gradientLine( icon.angle ?? DEFAULT_ANGLE );
		iconGradient = {
			id: `cf65-ig-${ id }`,
			x1,
			y1,
			x2,
			y2,
			from: icon.from,
			to: icon.to,
		};
	}

	const shape = sanitizeShape( attributes?.shapeType );
	if ( shape ) {
		classes.push( `cf65-icon--shape-${ shape }` );
		if ( shape === 'blob' ) {
			vars.push( [
				'--cf65-blob',
				blobUrl( attributes.shapeBlob ) ??
					blobUrl( Object.keys( BLOBS )[ 0 ] ),
			] );
		}
	}

	const background = sanitizeGradient( attributes?.shapeGradient );
	if ( background ) {
		classes.push( 'has-shape-gradient' );
		vars.push( [ '--cf65-shape-bg', cssGradient( background ) ] );
	}

	return {
		classes,
		style: vars
			.map( ( [ name, css ] ) => `${ name }:${ css }` )
			.join( ';' ),
		vars: Object.fromEntries( vars ),
		iconGradient,
	};
}

/**
 * Unsichtbares SVG mit dem Icon-Verlauf (Editor).
 *
 * @param {Object}      props
 * @param {Object|null} props.gradient `iconGradient` aus iconStyleOutput().
 * @return {Element|null} SVG.
 */
export function IconGradientDefs( { gradient } ) {
	if ( ! gradient ) {
		return null;
	}
	return (
		<svg
			className="cf65-icon-defs"
			width="0"
			height="0"
			aria-hidden="true"
			focusable="false"
		>
			<linearGradient
				id={ gradient.id }
				gradientUnits="userSpaceOnUse"
				x1={ gradient.x1 }
				y1={ gradient.y1 }
				x2={ gradient.x2 }
				y2={ gradient.y2 }
			>
				<stop offset="0" style={ { stopColor: gradient.from } } />
				<stop offset="1" style={ { stopColor: gradient.to } } />
			</linearGradient>
		</svg>
	);
}
