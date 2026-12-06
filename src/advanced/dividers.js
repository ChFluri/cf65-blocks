/**
 * Shape Divider – Spiegel von includes/Advanced/Dividers.php (gemeinsame
 * Fälle: tests/fixtures/advanced/dividers.json).
 */
import { sanitizeColor, sanitizeLength } from '../security/sanitize';
import { formatNumber } from './motion';
import { DIVIDER_SHAPES } from './shapes';

export const ATTRIBUTE = 'cf65Dividers';

export const POSITIONS = [ 'top', 'bottom' ];

export const MAX_LAYERS = 3;

const HEIGHT_VARS = {
	desktop: '--cf65-dv-h',
	tablet: '--cf65-dv-h-t',
	mobile: '--cf65-dv-h-m',
};

const isObject = ( value ) =>
	typeof value === 'object' && value !== null && ! Array.isArray( value );

/**
 * @param {unknown} value Rohwert einer Lage.
 * @return {Object|null} Bereinigt oder null.
 */
function sanitizeLayer( value ) {
	// PHP kann `{}` und `[]` nicht unterscheiden: leere Liste = leere Lage.
	if ( Array.isArray( value ) && value.length === 0 ) {
		return {};
	}
	if ( ! isObject( value ) ) {
		return null;
	}
	const layer = {};
	if (
		typeof value.shape === 'string' &&
		Object.prototype.hasOwnProperty.call( DIVIDER_SHAPES, value.shape )
	) {
		layer.shape = value.shape;
	}
	const color = sanitizeColor( value.color );
	if ( color !== null ) {
		layer.color = color;
	}
	if (
		typeof value.opacity === 'number' &&
		Number.isFinite( value.opacity )
	) {
		layer.opacity = Math.max( 0, Math.min( 1, value.opacity ) );
	}
	if ( isObject( value.height ) ) {
		const heights = {};
		for ( const device of Object.keys( HEIGHT_VARS ) ) {
			const length = sanitizeLength( value.height[ device ] );
			if ( length !== null ) {
				heights[ device ] = length;
			}
		}
		if ( Object.keys( heights ).length ) {
			layer.height = heights;
		}
	}
	for ( const flag of [ 'flipX', 'invert' ] ) {
		if ( value[ flag ] === true ) {
			layer[ flag ] = true;
		}
	}
	return layer;
}

/**
 * Normalisiert das Attribut.
 *
 * @param {unknown} value Rohwert.
 * @return {Object|null} Bereinigt oder null (entfernen).
 */
export function sanitizeDividers( value ) {
	if ( ! isObject( value ) ) {
		return null;
	}
	const clean = {};
	for ( const position of POSITIONS ) {
		const layers = value[ position ];
		if ( ! Array.isArray( layers ) ) {
			continue;
		}
		const list = layers
			.slice( 0, MAX_LAYERS )
			.map( sanitizeLayer )
			.filter( ( layer ) => layer !== null );
		if ( list.length ) {
			clean[ position ] = list;
		}
	}
	return Object.keys( clean ).length ? clean : null;
}

/**
 * Lagen für die Ausgabe (wie Dividers::layers()).
 *
 * @param {unknown} value Rohwert des Attributs.
 * @return {Object<string, Array<{path: string, classes: string[], style: string, vars: Object}>>} Lagen pro Rand.
 */
export function dividerLayers( value ) {
	const dividers = sanitizeDividers( value ) ?? {};
	const fallback = Object.values( DIVIDER_SHAPES )[ 0 ];
	const result = {};
	for ( const [ position, layers ] of Object.entries( dividers ) ) {
		result[ position ] = layers.map( ( layer ) => {
			const classes = [ 'cf65-dividers__layer' ];
			if ( layer.flipX ) {
				classes.push( 'is-flip-x' );
			}
			if ( layer.invert ) {
				classes.push( 'is-invert' );
			}
			const vars = [];
			if ( layer.color ) {
				vars.push( [ 'fill', layer.color ] );
			}
			if ( layer.opacity !== undefined && layer.opacity !== 1 ) {
				vars.push( [ 'opacity', formatNumber( layer.opacity ) ] );
			}
			for ( const [ device, height ] of Object.entries(
				layer.height ?? {}
			) ) {
				vars.push( [ HEIGHT_VARS[ device ], height ] );
			}
			return {
				path: DIVIDER_SHAPES[ layer.shape ] ?? fallback,
				classes,
				style: vars
					.map( ( [ name, css ] ) => `${ name }:${ css }` )
					.join( ';' ),
				vars: Object.fromEntries( vars ),
			};
		} );
	}
	return result;
}

/**
 * Markup der Divider (Editor).
 *
 * @param {Object}  props
 * @param {unknown} props.value Attribut `cf65Dividers`.
 * @return {Element[]} Elemente.
 */
export function DividersMarkup( { value } ) {
	return Object.entries( dividerLayers( value ) ).map(
		( [ position, layers ] ) => (
			<div
				key={ position }
				className={ `cf65-dividers cf65-dividers--${ position }` }
				aria-hidden="true"
			>
				{ layers.map( ( layer, index ) => (
					<svg
						key={ index }
						className={ layer.classes.join( ' ' ) }
						viewBox="0 0 1000 100"
						preserveAspectRatio="none"
						focusable="false"
						style={ layer.vars }
					>
						<path d={ layer.path } />
					</svg>
				) ) }
			</div>
		)
	);
}
