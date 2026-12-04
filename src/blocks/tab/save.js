/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): `<div>` mit dem
 * Titel als Überschrift (h2–h6) und dem Inhalt (Innenblöcke). Mit Plugin
 * und JavaScript wird der Titel zum Reiter (TabsRenderer) und die
 * Überschrift ausgeblendet; ohne bleibt ein lesbarer Abschnitt. Änderungen
 * erfordern eine neue Fixture unter tests/fixtures/blocks/tab/ und eine
 * `deprecated`-Definition.
 */
import {
	RichText,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';

import { safeTitleLevel } from '../../components/title-level';
import { blockClassName } from '../../extensions/unique-id';

export const TITLE_CLASS = 'cf65-tab__title';
export const CONTENT_CLASS = 'cf65-tab__content';

export default function save( { attributes } ) {
	const { uniqueId, title, level } = attributes;
	return (
		<div
			{ ...useBlockProps.save( {
				className: blockClassName( 'tab', uniqueId ),
			} ) }
		>
			<RichText.Content
				tagName={ `h${ safeTitleLevel( level ) }` }
				className={ TITLE_CLASS }
				value={ title }
			/>
			<div
				{ ...useInnerBlocksProps.save( { className: CONTENT_CLASS } ) }
			/>
		</div>
	);
}
