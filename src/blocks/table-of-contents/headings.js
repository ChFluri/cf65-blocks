/**
 * Überschriften für die Editor-Vorschau des Inhaltsverzeichnisses.
 * Auf der Website baut der Server die Liste aus dem fertigen HTML
 * (TocRenderer); hier zählen die Überschrift-Blöcke im Editor.
 */

const HEADING_BLOCKS = [ 'core/heading', 'cf65/heading' ];

/**
 * Ebene auf 2–6 begrenzen.
 *
 * @param {unknown} value    Wert.
 * @param {number}  fallback Standard.
 * @return {number} Ebene.
 */
export function clampLevel( value, fallback ) {
	return Number.isInteger( value ) && value >= 2 && value <= 6
		? value
		: fallback;
}

/**
 * Ebenenbereich (min ≤ max).
 *
 * @param {Object} attributes Attribute.
 * @return {{min: number, max: number}} Bereich.
 */
export function levelRange( attributes ) {
	const min = clampLevel( attributes.minLevel, 2 );
	const max = clampLevel( attributes.maxLevel, 3 );
	return { min: Math.min( min, max ), max: Math.max( min, max ) };
}

/**
 * @param {unknown} html RichText-Wert.
 * @return {string} Reiner Text.
 */
function plainText( html ) {
	if ( typeof html !== 'string' ) {
		return '';
	}
	const doc = new window.DOMParser().parseFromString( html, 'text/html' );
	return ( doc.body.textContent ?? '' ).replace( /\s+/g, ' ' ).trim();
}

/**
 * Überschriften in Dokumentreihenfolge (auch in verschachtelten Blöcken).
 *
 * @param {Array}  blocks Blöcke aus dem Editor.
 * @param {Object} range  `{ min, max }`.
 * @return {Array<{level: number, text: string, clientId: string}>} Überschriften.
 */
export function collectHeadings( blocks, range ) {
	const list = [];
	const walk = ( items ) => {
		for ( const block of items ?? [] ) {
			if ( HEADING_BLOCKS.includes( block.name ) ) {
				const level = Number( block.attributes?.level ?? 2 );
				const text = plainText(
					String( block.attributes?.content ?? '' )
				);
				if ( level >= range.min && level <= range.max && text ) {
					list.push( { level, text, clientId: block.clientId } );
				}
			}
			walk( block.innerBlocks );
		}
	};
	walk( blocks );
	return list;
}
