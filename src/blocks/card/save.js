/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): `<div>` mit den
 * Innenblöcken als direkten Kindern, keine Inline-Styles. Mit Link steht
 * davor ein leeres `<a>`, das die ganze Karte bedeckt (wie bei der Spalte);
 * die Lage des Bildes ist eine Klasse. Ohne diese Einstellungen bleibt das
 * Markup byte-identisch. Änderungen erfordern eine neue Fixture unter
 * tests/fixtures/blocks/card/ und eine `deprecated`-Definition.
 */
import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';

import { linkProps } from '../../components/link';
import { blockClassName } from '../../extensions/unique-id';

export const MEDIA_POSITIONS = [ 'top', 'bottom', 'left', 'right', 'cover' ];

/**
 * @param {Object} attributes Attribute.
 * @return {string} Klassen ohne die des Links.
 */
export function cardClassName( attributes ) {
	const { uniqueId, mediaPosition, mediaStack, mediaHover } = attributes;
	const beside = [ 'left', 'right' ].includes( mediaPosition );
	return [
		blockClassName( 'card', uniqueId ),
		MEDIA_POSITIONS.includes( mediaPosition ) &&
			`has-media has-media-${ mediaPosition }`,
		beside && mediaStack === false && 'is-media-fixed',
		mediaHover === true && 'has-media-hover',
	]
		.filter( Boolean )
		.join( ' ' );
}

export default function save( { attributes } ) {
	const { linkLabel } = attributes;
	const link = linkProps( attributes );
	const className = cardClassName( attributes );
	const { children, ...blockProps } = useInnerBlocksProps.save(
		useBlockProps.save( {
			className: link ? `${ className } cf65-card--linked` : className,
		} )
	);
	const label = typeof linkLabel === 'string' ? linkLabel.trim() : '';

	return (
		<div { ...blockProps }>
			{ link && (
				<a
					className="cf65-card__link"
					{ ...link }
					aria-label={ label || undefined }
				/>
			) }
			{ children }
		</div>
	);
}
