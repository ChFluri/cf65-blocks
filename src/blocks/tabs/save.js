/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): `<div>` mit den
 * Tabs (cf65/tab) als Abschnitten untereinander; `is-vertical` stellt die
 * Reiter links neben den Inhalt. Reiterleiste, ARIA-Rollen und
 * Interactivity-Direktiven ergänzt der Server zur Laufzeit (TabsRenderer).
 * Änderungen erfordern eine neue Fixture unter tests/fixtures/blocks/tabs/
 * und eine `deprecated`-Definition.
 */
import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';

import { blockClassName } from '../../extensions/unique-id';

export const VERTICAL_CLASS = 'is-vertical';
export const LIST_CLASS = 'cf65-tabs__list';
export const TAB_CLASS = 'cf65-tabs__tab';

/**
 * Klassen des Wrappers.
 *
 * @param {Object} attributes Block-Attribute.
 * @return {string} Klassen.
 */
export function tabsClassName( attributes ) {
	const base = blockClassName( 'tabs', attributes.uniqueId );
	return attributes.orientation === 'vertical'
		? `${ base } ${ VERTICAL_CLASS }`
		: base;
}

export default function save( { attributes } ) {
	const blockProps = useBlockProps.save( {
		className: tabsClassName( attributes ),
	} );
	return <div { ...useInnerBlocksProps.save( blockProps ) } />;
}
