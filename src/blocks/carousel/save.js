/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): `<div>` mit der
 * Spur `.cf65-carousel__track`, darin die Folien (cf65/carousel-slide)
 * nebeneinander. Die Spur scrollt waagrecht mit Einrasten (CSS), auch ohne
 * JavaScript. Rollen, Pfeile, Punkte und Interactivity-Direktiven ergänzt
 * der Server zur Laufzeit (CarouselRenderer). Änderungen erfordern eine
 * neue Fixture unter tests/fixtures/blocks/carousel/ und eine
 * `deprecated`-Definition.
 */
import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';

import { blockClassName } from '../../extensions/unique-id';

export const TRACK_CLASS = 'cf65-carousel__track';

export default function save( { attributes } ) {
	return (
		<div
			{ ...useBlockProps.save( {
				className: blockClassName( 'carousel', attributes.uniqueId ),
			} ) }
		>
			<div
				{ ...useInnerBlocksProps.save( { className: TRACK_CLASS } ) }
			/>
		</div>
	);
}
