/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): `<section>` mit
 * innerem Wrapper (begrenzte Inhaltsbreite) und den Innenblöcken. Das
 * Overlay ist ein `::before` im CSS, nicht im Markup. Mit Link steht vor
 * dem Wrapper ein leeres `<a>`, das den ganzen Hero bedeckt (wie bei Spalte
 * und Karte); ohne Link bleibt das Markup byte-identisch. Änderungen
 * erfordern eine neue Fixture unter tests/fixtures/blocks/hero/ und eine
 * `deprecated`-Definition.
 */
import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';

import { linkProps } from '../../components/link';
import { blockClassName } from '../../extensions/unique-id';

export const INNER_CLASS = 'cf65-hero__inner';

export default function save( { attributes } ) {
	const { uniqueId, linkLabel } = attributes;
	const link = linkProps( attributes );
	const className = blockClassName( 'hero', uniqueId );
	const label = typeof linkLabel === 'string' ? linkLabel.trim() : '';
	return (
		<section
			{ ...useBlockProps.save( {
				className: link
					? `${ className } cf65-hero--linked`
					: className,
			} ) }
		>
			{ link && (
				<a
					className="cf65-hero__link"
					{ ...link }
					aria-label={ label || undefined }
				/>
			) }
			<div
				{ ...useInnerBlocksProps.save( { className: INNER_CLASS } ) }
			/>
		</section>
	);
}
