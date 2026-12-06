/**
 * Transform (UMSETZPLAN Kap. 4.7) – Spiegel von
 * AdvancedRenderer::transform_state(): Welche Transform-Werte ein Block hat
 * (bestimmt die Klassen `cf65-transform` und `cf65-transform-hover`). Die
 * Werte selbst schreibt der CSS-Generator (Panel „transform“ in panels.json).
 */
import { PANELS } from '../extensions/panels/definitions';
import {
	sanitizeAngle,
	sanitizeLength,
	sanitizeNumber,
} from '../security/sanitize';

const PREFIX = '--cf65-tf-';
const DEVICES = [ 'desktop', 'tablet', 'mobile' ];

const SANITIZE = {
	length: sanitizeLength,
	angle: sanitizeAngle,
	number: sanitizeNumber,
};

/** Map-Einträge des Panels „transform“. */
export const TRANSFORM_STYLES = PANELS.transform.styles;

/** Alle Attribute des Panels (zum Zurücksetzen). */
export const TRANSFORM_ATTRIBUTES = Object.keys( PANELS.transform.attributes );

/**
 * @param {Object} attributes Block-Attribute.
 * @return {{normal: boolean, hover: boolean}} Vorhandene Werte.
 */
export function transformState( attributes ) {
	const state = { normal: false, hover: false };
	for ( const entry of TRANSFORM_STYLES ) {
		if ( ! entry.property.startsWith( PREFIX ) ) {
			continue;
		}
		const sanitize = SANITIZE[ entry.type ];
		const raw = attributes?.[ entry.attr ];
		let values = [ raw ];
		if ( entry.responsive ) {
			values =
				raw && typeof raw === 'object' && ! Array.isArray( raw )
					? DEVICES.filter( ( device ) => device in raw ).map(
							( device ) => raw[ device ]
						)
					: [];
		}
		if (
			sanitize &&
			values.some( ( value ) => sanitize( value ) !== null )
		) {
			state[ entry.state === 'hover' ? 'hover' : 'normal' ] = true;
		}
	}
	return state;
}

/**
 * @param {Object} attributes Block-Attribute.
 * @return {string[]} Klassen für das äussere Element.
 */
export function transformClasses( attributes ) {
	const { normal, hover } = transformState( attributes );
	const classes = [];
	if ( normal || hover ) {
		classes.push( 'cf65-transform' );
	}
	if ( hover ) {
		classes.push( 'cf65-transform-hover' );
	}
	return classes;
}
