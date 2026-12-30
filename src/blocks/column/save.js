/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1):
 * `<div>` mit dem Inhalt der Spalte, keine Inline-Styles. Mit Link steht
 * davor ein leeres `<a>`, das per CSS die ganze Spalte bedeckt: Um den
 * Inhalt herum wäre es ungültig, sobald darin weitere Links stehen. Es steht
 * zuerst, damit der Server bei verschachtelten Spalten den richtigen Link
 * findet. Ohne Link bleibt das Markup byte-identisch. Änderungen
 * erfordern eine neue Fixture unter tests/fixtures/blocks/columns/ und eine
 * `deprecated`-Definition.
 */
import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';

import { linkProps } from '../../components/link';
import { blockClassName } from '../../extensions/unique-id';

export const LINK_CLASS = 'cf65-column__link';

export default function save( { attributes } ) {
	const { uniqueId, linkLabel } = attributes;
	const link = linkProps( attributes );
	const className = blockClassName( 'column', uniqueId );
	const { children, ...blockProps } = useInnerBlocksProps.save(
		useBlockProps.save( {
			className: link ? `${ className } cf65-column--linked` : className,
		} )
	);
	const label = typeof linkLabel === 'string' ? linkLabel.trim() : '';

	return (
		<div { ...blockProps }>
			{ link && (
				<a
					className={ LINK_CLASS }
					{ ...link }
					aria-label={ label || undefined }
				/>
			) }
			{ children }
		</div>
	);
}
