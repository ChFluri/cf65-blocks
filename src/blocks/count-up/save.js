/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): `<p>` mit dem Text
 * der Zahl (Endwert). Zähler, Screenreader-Text und Interactivity-Direktiven
 * ergänzt der Server zur Laufzeit (RevealRenderer). Änderungen erfordern
 * eine neue Fixture unter tests/fixtures/blocks/count-up/ und eine
 * `deprecated`-Definition.
 */
import { RichText, useBlockProps } from '@wordpress/block-editor';

import { blockClassName } from '../../extensions/unique-id';

export default function save( { attributes } ) {
	return (
		<RichText.Content
			{ ...useBlockProps.save( {
				className: blockClassName( 'count-up', attributes.uniqueId ),
			} ) }
			tagName="p"
			value={ attributes.number }
		/>
	);
}
