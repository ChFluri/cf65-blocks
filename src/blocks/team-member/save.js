/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): `<div>` mit den
 * Innenblöcken als direkten Kindern; das erste Bild (cf65/image) ist das
 * Foto. `is-layout-side` stellt es links neben den übrigen Inhalt.
 * Änderungen erfordern eine neue Fixture unter
 * tests/fixtures/blocks/team-member/ und eine `deprecated`-Definition.
 * Mit Link steht davor das leere `<a>` aus components/box-link.js.
 */
import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';

import { BoxLink, boxClassName } from '../../components/box-link';
import { blockClassName } from '../../extensions/unique-id';

export const SIDE_CLASS = 'is-layout-side';

/**
 * Klassen des Wrappers.
 *
 * @param {Object} attributes Block-Attribute.
 * @return {string} Klassen.
 */
export function teamMemberClassName( attributes ) {
	const base = blockClassName( 'team-member', attributes.uniqueId );
	return attributes.layout === 'side' ? `${ base } ${ SIDE_CLASS }` : base;
}

export default function save( { attributes } ) {
	const blockProps = useBlockProps.save( {
		className: boxClassName(
			teamMemberClassName( attributes ),
			attributes
		),
	} );
	const { children, ...wrapper } = useInnerBlocksProps.save( blockProps );
	return (
		<div { ...wrapper }>
			<BoxLink attributes={ attributes } />
			{ children }
		</div>
	);
}
