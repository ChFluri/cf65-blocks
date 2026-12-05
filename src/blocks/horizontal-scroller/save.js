/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): `<div>` mit der
 * Spur `.cf65-scroller__track`, darin die Innenblöcke nebeneinander. Die
 * Spur scrollt waagrecht (CSS), auch ohne JavaScript. Tastaturfokus,
 * Bezeichnung und die optionalen Pfeile ergänzt der Server zur Laufzeit
 * (ScrollerRenderer). Änderungen erfordern eine neue Fixture unter
 * tests/fixtures/blocks/horizontal-scroller/ und eine
 * `deprecated`-Definition.
 */
import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';

import { blockClassName } from '../../extensions/unique-id';

export const TRACK_CLASS = 'cf65-scroller__track';

/**
 * Klassen des Wrappers (Kurzname `scroller`).
 *
 * @param {Object} attributes Block-Attribute.
 * @return {string} Klassen.
 */
export function scrollerClassName( attributes ) {
	return blockClassName( 'scroller', attributes.uniqueId );
}

export default function save( { attributes } ) {
	return (
		<div
			{ ...useBlockProps.save( {
				className: scrollerClassName( attributes ),
			} ) }
		>
			<div
				{ ...useInnerBlocksProps.save( { className: TRACK_CLASS } ) }
			/>
		</div>
	);
}
