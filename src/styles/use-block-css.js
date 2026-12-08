/**
 * Hook: CSS einer Blockinstanz im Editor (memoisiert).
 *
 * Im Debug-Modus (`window.cf65BlocksConfig.debug`, nur für Admins) wird
 * jede Neuberechnung mit `performance.measure` erfasst
 * (DevTools → Performance bzw. `performance.getEntriesByName`).
 */
import { useSelect } from '@wordpress/data';
import { useMemo } from '@wordpress/element';

import { ATTRIBUTE, mergeStyle, STORE } from '../block-styles/attributes';
import { generateCss } from './generator';

export const MEASURE_NAME = 'cf65-css';

/**
 * @return {boolean} true, wenn der Debug-Modus für den Editor aktiv ist.
 */
function isDebug() {
	return globalThis.window?.cf65BlocksConfig?.debug === true;
}

/**
 * Erzeugt CSS und misst die Dauer im Debug-Modus.
 *
 * @param {unknown}  uniqueId   Block-ID.
 * @param {Object[]} map        Style-Map aus block.json.
 * @param {Object}   attributes Block-Attribute.
 * @return {string} CSS.
 */
export function measuredCss( uniqueId, map, attributes ) {
	if ( ! isDebug() || typeof performance?.mark !== 'function' ) {
		return generateCss( uniqueId, map, attributes );
	}
	const start = performance.now();
	const css = generateCss( uniqueId, map, attributes );
	performance.measure( MEASURE_NAME, {
		start,
		end: performance.now(),
		detail: { uniqueId, bytes: css.length },
	} );
	return css;
}

/**
 * @param {unknown}  uniqueId   Block-ID.
 * @param {Object[]} map        Style-Map aus block.json.
 * @param {Object}   attributes Block-Attribute.
 * @return {string} CSS.
 */
export default function useBlockCss( uniqueId, map, attributes ) {
	// Werte des Block-Stils (wie BlockStyles::merge() im Frontend).
	const styleId = attributes[ ATTRIBUTE ];
	const style = useSelect(
		( select ) =>
			styleId ? select( STORE )?.getStyle( styleId ) : undefined,
		[ styleId ]
	);
	return useMemo(
		() =>
			measuredCss(
				uniqueId,
				map,
				mergeStyle( attributes, style?.attributes )
			),
		[ uniqueId, map, attributes, style ]
	);
}
