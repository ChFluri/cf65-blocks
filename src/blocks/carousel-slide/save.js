/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): `<div>` mit dem
 * Inhalt der Folie (Innenblöcke). Rolle und Beschriftung („2 von 5“)
 * ergänzt der Server (CarouselRenderer). Änderungen erfordern eine neue
 * Fixture unter tests/fixtures/blocks/carousel-slide/ und eine
 * `deprecated`-Definition.
 */
import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';

import { blockClassName } from '../../extensions/unique-id';

export default function save( { attributes } ) {
	return (
		<div
			{ ...useInnerBlocksProps.save(
				useBlockProps.save( {
					className: blockClassName(
						'carousel-slide',
						attributes.uniqueId
					),
				} )
			) }
		/>
	);
}
