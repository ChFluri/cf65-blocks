/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): `<details>` (offen,
 * wenn `open`) mit `<summary>` (Titel als Überschrift h2–h6 und leerer
 * Icon-Platzhalter, gefüllt vom Accordion) und dem Inhalt (Innenblöcke).
 * Ohne JavaScript und ohne Plugin klappt der Browser die Einträge auf.
 * Änderungen erfordern eine neue Fixture unter
 * tests/fixtures/blocks/accordion-item/ und eine `deprecated`-Definition.
 */
import {
	RichText,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';

import { safeTitleLevel } from '../../components/title-level';
import { blockClassName } from '../../extensions/unique-id';
import { IconSlot } from '../../icons/library';

export const SUMMARY_CLASS = 'cf65-accordion-item__summary';
export const TITLE_CLASS = 'cf65-accordion-item__title';
export const CONTENT_CLASS = 'cf65-accordion-item__content';

export default function save( { attributes } ) {
	const { uniqueId, title, level, open } = attributes;
	return (
		<details
			{ ...useBlockProps.save( {
				className: blockClassName( 'accordion-item', uniqueId ),
			} ) }
			open={ open ? true : undefined }
		>
			<summary className={ SUMMARY_CLASS }>
				<RichText.Content
					tagName={ `h${ safeTitleLevel( level ) }` }
					className={ TITLE_CLASS }
					value={ title }
				/>
				<IconSlot />
			</summary>
			<div
				{ ...useInnerBlocksProps.save( { className: CONTENT_CLASS } ) }
			/>
		</details>
	);
}
