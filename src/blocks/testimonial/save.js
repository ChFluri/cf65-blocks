/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): `<div>` mit den
 * Innenblöcken als direkten Kindern. Das erste Bild (cf65/image) und alles
 * danach bilden die Person: Foto links, Name und Funktion rechts daneben.
 * Änderungen erfordern eine neue Fixture unter
 * tests/fixtures/blocks/testimonial/ und eine `deprecated`-Definition.
 * Mit Link steht davor das leere `<a>` aus components/box-link.js.
 */
import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';

import { BoxLink, boxClassName } from '../../components/box-link';
import { blockClassName } from '../../extensions/unique-id';

export default function save( { attributes } ) {
	const blockProps = useBlockProps.save( {
		className: boxClassName(
			blockClassName( 'testimonial', attributes.uniqueId ),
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
