/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): `<div>` mit dem
 * Inhalt (Innenblöcke) in `.cf65-expand__content`. Button, Kürzung und
 * Interactivity-Direktiven ergänzt der Server zur Laufzeit
 * (ExpandRenderer); ohne Plugin oder JavaScript ist der ganze Inhalt
 * sichtbar. Änderungen erfordern eine neue Fixture unter
 * tests/fixtures/blocks/expand/ und eine `deprecated`-Definition.
 */
import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';

import { blockClassName } from '../../extensions/unique-id';

export const CONTENT_CLASS = 'cf65-expand__content';
export const TOGGLE_CLASS = 'cf65-expand__toggle';

export default function save( { attributes } ) {
	return (
		<div
			{ ...useBlockProps.save( {
				className: blockClassName( 'expand', attributes.uniqueId ),
			} ) }
		>
			<div
				{ ...useInnerBlocksProps.save( { className: CONTENT_CLASS } ) }
			/>
		</div>
	);
}
