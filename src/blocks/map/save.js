/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): `<div>` mit dem
 * Platzhalter: Adresse (optional) und Link auf openstreetmap.org. Ohne
 * Plugin oder JavaScript bleibt das so. Knopf „Karte laden“, Hinweis zum
 * Datenschutz und die Kartenfläche ergänzt der Server (MapRenderer).
 * Änderungen erfordern eine neue Fixture unter tests/fixtures/blocks/map/
 * und eine `deprecated`-Definition.
 */
import { useBlockProps } from '@wordpress/block-editor';

import { blockClassName } from '../../extensions/unique-id';
import { osmUrl } from './coordinates';

export const PLACEHOLDER_CLASS = 'cf65-map__placeholder';
export const ADDRESS_CLASS = 'cf65-map__address';
export const LINK_CLASS = 'cf65-map__link';
export const DEFAULT_LINK_TEXT = 'Auf OpenStreetMap öffnen';

/**
 * @param {unknown} value Attribut `linkText`.
 * @return {string} Linktext (Standard falls leer).
 */
export function linkText( value ) {
	const text = typeof value === 'string' ? value.trim() : '';
	return text || DEFAULT_LINK_TEXT;
}

export default function save( { attributes } ) {
	const href = osmUrl( attributes );
	if ( ! href ) {
		return null;
	}
	const address =
		typeof attributes.address === 'string' ? attributes.address.trim() : '';

	return (
		<div
			{ ...useBlockProps.save( {
				className: blockClassName( 'map', attributes.uniqueId ),
			} ) }
		>
			<div className={ PLACEHOLDER_CLASS }>
				{ address && <p className={ ADDRESS_CLASS }>{ address }</p> }
				<a className={ LINK_CLASS } href={ href }>
					{ linkText( attributes.linkText ) }
				</a>
			</div>
		</div>
	);
}
