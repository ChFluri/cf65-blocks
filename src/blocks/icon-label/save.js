/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): Wrapper, Icon-
 * Platzhalter (SVG beim Rendern) und Text. Mit Link steht davor ein leeres
 * `<a>`, das per CSS den ganzen Block bedeckt (wie bei cf65/column), weil der
 * Text selbst Links enthalten kann. Änderungen erfordern eine neue
 * Fixture unter tests/fixtures/blocks/icon-label/ und eine
 * `deprecated`-Definition.
 */
import { RichText, useBlockProps } from '@wordpress/block-editor';
import { create, getTextContent } from '@wordpress/rich-text';

import { linkProps } from '../../components/link';
import { blockClassName } from '../../extensions/unique-id';
import { IconSlot } from '../../icons/library';

export const TEXT_CLASS = 'cf65-icon-label__text';

export const LINK_CLASS = 'cf65-icon-label__link';

/**
 * Beschriftung des Links: eigene, sonst der sichtbare Text.
 *
 * @param {Object} attributes Attribute.
 * @return {string|undefined} Text.
 */
function linkText( attributes ) {
	const { linkLabel, content } = attributes;
	const own = typeof linkLabel === 'string' ? linkLabel.trim() : '';
	const html = typeof content === 'string' ? content : '';
	return own || getTextContent( create( { html } ) ).trim() || undefined;
}

export default function save( { attributes } ) {
	const link = linkProps( attributes );
	return (
		<div
			{ ...useBlockProps.save( {
				className: blockClassName( 'icon-label', attributes.uniqueId ),
			} ) }
		>
			{ link && (
				<a
					className={ LINK_CLASS }
					{ ...link }
					aria-label={ linkText( attributes ) }
				/>
			) }
			<IconSlot name={ attributes.icon } />
			<RichText.Content
				tagName="span"
				className={ TEXT_CLASS }
				value={ attributes.content }
			/>
		</div>
	);
}
