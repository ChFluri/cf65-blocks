/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): `<div role="separator">`
 * statt `<hr>`, damit Theme-Stile für `hr` die Linie nicht verändern.
 * Änderungen erfordern eine neue Fixture unter tests/fixtures/blocks/divider/
 * und eine `deprecated`-Definition.
 */
import { useBlockProps } from '@wordpress/block-editor';

import { blockClassName } from '../../extensions/unique-id';

export const DESIGNS = [ 'bar', 'dots', 'asterisks' ];

/**
 * Eine Klasse für die Form kommt nur dazu, wenn eine gewählt ist.
 *
 * @param {Object} attributes            Attribute.
 * @param {string} [attributes.uniqueId] Block-ID.
 * @param {string} [attributes.design]   Form.
 * @return {string} Klassen.
 */
export function dividerClassName( { uniqueId, design } ) {
	const base = blockClassName( 'divider', uniqueId );
	return DESIGNS.includes( design )
		? `${ base } is-design-${ design }`
		: base;
}

export default function save( { attributes } ) {
	return (
		<div
			{ ...useBlockProps.save( {
				className: dividerClassName( attributes ),
				role: 'separator',
			} ) }
		/>
	);
}
