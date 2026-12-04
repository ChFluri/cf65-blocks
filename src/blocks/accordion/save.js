/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): `<div>` mit den
 * Einträgen (cf65/accordion-item, je ein `<details>`). „Nur einer offen“
 * setzt der Server zur Laufzeit über das `name`-Attribut der Einträge
 * (AccordionRenderer); das Icon kommt in die Platzhalter der Einträge
 * (`iconFallback`). Änderungen erfordern eine neue Fixture unter
 * tests/fixtures/blocks/accordion/ und eine `deprecated`-Definition.
 */
import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';

import { blockClassName } from '../../extensions/unique-id';

export default function save( { attributes } ) {
	const blockProps = useBlockProps.save( {
		className: blockClassName( 'accordion', attributes.uniqueId ),
	} );
	return <div { ...useInnerBlocksProps.save( blockProps ) } />;
}
