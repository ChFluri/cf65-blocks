/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1):
 * Wrapper + Link mit fester Klasse, keine Inline-Styles; nur mit Icon dazu ein
 * Platzhalter (SVG beim Rendern) und ein `<span>` um den Text. Änderungen hier
 * erfordern eine neue Fixture unter tests/fixtures/blocks/button/ und eine
 * `deprecated`-Definition.
 */
import { RichText, useBlockProps } from '@wordpress/block-editor';

import { blockClassName } from '../../extensions/unique-id';
import { IconSlot } from '../../icons/library';
import { sanitizeUrl } from '../../security/sanitize';

export const LINK_CLASS = 'cf65-button__link';
export const TEXT_CLASS = 'cf65-button__text';

export default function save( { attributes } ) {
	const { uniqueId, icon, content, url, opensInNewTab } = attributes;
	const href = sanitizeUrl( url ) ?? undefined;
	const newTab = Boolean( href && opensInNewTab );
	const link = {
		href,
		target: newTab ? '_blank' : undefined,
		rel: newTab ? 'noopener' : undefined,
	};
	const blockProps = useBlockProps.save( {
		className: blockClassName( 'button', uniqueId ),
	} );

	return (
		<div { ...blockProps }>
			{ icon ? (
				<a className={ LINK_CLASS } { ...link }>
					<IconSlot name={ icon } />
					<RichText.Content
						tagName="span"
						className={ TEXT_CLASS }
						value={ content }
					/>
				</a>
			) : (
				<RichText.Content
					tagName="a"
					className={ LINK_CLASS }
					{ ...link }
					value={ content }
				/>
			) }
		</div>
	);
}
