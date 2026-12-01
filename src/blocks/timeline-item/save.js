/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): `<div>` mit dem
 * Inhalt des Eintrags; der Punkt ist ein `::before` (Stile in
 * timeline/style.scss). Änderungen erfordern eine neue Fixture unter
 * tests/fixtures/blocks/timeline-item/ und eine `deprecated`-Definition.
 */
import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';

import { blockClassName } from '../../extensions/unique-id';

export default function save( { attributes } ) {
	const blockProps = useBlockProps.save( {
		className: blockClassName( 'timeline-item', attributes.uniqueId ),
	} );
	return <div { ...useInnerBlocksProps.save( blockProps ) } />;
}
