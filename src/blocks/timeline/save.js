/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): `<div>` mit den
 * Einträgen (cf65/timeline-item); Linie und Punkte kommen aus dem CSS
 * (`::before`). `is-layout-alternate` setzt die Einträge ab Tablet-Breite
 * abwechselnd links und rechts der Linie. Änderungen erfordern eine neue
 * Fixture unter tests/fixtures/blocks/timeline/ und eine
 * `deprecated`-Definition.
 */
import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';

import { blockClassName } from '../../extensions/unique-id';

export const ALTERNATE_CLASS = 'is-layout-alternate';

/**
 * Klassen des Wrappers.
 *
 * @param {Object} attributes Block-Attribute.
 * @return {string} Klassen.
 */
export function timelineClassName( attributes ) {
	const base = blockClassName( 'timeline', attributes.uniqueId );
	return attributes.layout === 'alternate'
		? `${ base } ${ ALTERNATE_CLASS }`
		: base;
}

export default function save( { attributes } ) {
	const blockProps = useBlockProps.save( {
		className: timelineClassName( attributes ),
	} );
	return <div { ...useInnerBlocksProps.save( blockProps ) } />;
}
