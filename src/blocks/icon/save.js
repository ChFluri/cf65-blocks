/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): Wrapper + Icon-
 * Platzhalter, mit Link in `<a>` (ohne Link byte-identisch). Das SVG wird nicht gespeichert (kses), sondern beim Rendern
 * eingesetzt (includes/Icons/IconRenderer). Änderungen erfordern eine neue
 * Fixture unter tests/fixtures/blocks/icon/ und eine `deprecated`-Definition.
 */
import { useBlockProps } from '@wordpress/block-editor';

import { linkProps } from '../../components/link';
import { blockClassName } from '../../extensions/unique-id';
import { IconSlot } from '../../icons/library';

export const LINK_CLASS = 'cf65-icon__link';

export default function save( { attributes } ) {
	const link = linkProps( attributes );
	const slot = (
		<IconSlot name={ attributes.icon } label={ attributes.label } />
	);
	return (
		<div
			{ ...useBlockProps.save( {
				className: blockClassName( 'icon', attributes.uniqueId ),
			} ) }
		>
			{ link ? (
				<a className={ LINK_CLASS } { ...link }>
					{ slot }
				</a>
			) : (
				slot
			) }
		</div>
	);
}
