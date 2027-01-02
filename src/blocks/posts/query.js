/**
 * Reine Hilfen für die Abfrage-Einstellungen im Editor (testbar ohne
 * WordPress). Die verbindliche Prüfung macht der Server (QueryBuilder).
 */

/** Felder, die die Abfrage bestimmen (für Vorschau-Abruf und Abhängigkeiten). */
export const QUERY_ATTRIBUTES = [
	'inheritQuery',
	'postType',
	'perPage',
	'offset',
	'orderBy',
	'order',
	'metaKey',
	'metaType',
	'taxQuery',
	'authors',
	'include',
	'exclude',
	'excludeCurrent',
];

/** Elemente der festen Layouts (wie ItemRenderer::ELEMENTS). */
export const ELEMENTS = [
	'image',
	'title',
	'date',
	'author',
	'terms',
	'comments',
	'excerpt',
	'button',
];

export const DEFAULT_ELEMENTS = [
	'image',
	'title',
	'date',
	'excerpt',
	'button',
];

/**
 * Nur die Abfrage-Attribute.
 *
 * @param {Object} attributes Block-Attribute.
 * @return {Object} Teilmenge.
 */
export function queryAttributes( attributes ) {
	const query = {};
	for ( const key of QUERY_ATTRIBUTES ) {
		if ( attributes[ key ] !== undefined ) {
			query[ key ] = attributes[ key ];
		}
	}
	return query;
}

/**
 * IDs aus einer Eingabe wie „12, 7 30“ (positive Ganzzahlen, ohne Doppelte).
 *
 * @param {string} text Eingabe.
 * @return {number[]} IDs.
 */
export function parseIds( text ) {
	const ids = [];
	for ( const part of String( text ?? '' ).split( /[\s,;]+/ ) ) {
		if ( /^[1-9][0-9]{0,9}$/.test( part ) ) {
			const id = Number( part );
			if ( ! ids.includes( id ) ) {
				ids.push( id );
			}
		}
	}
	return ids;
}

/**
 * IDs als Text für das Eingabefeld.
 *
 * @param {unknown} ids Attribut.
 * @return {string} Text.
 */
export function formatIds( ids ) {
	return Array.isArray( ids ) ? ids.join( ', ' ) : '';
}

/**
 * Bekannte Elemente in Reihenfolge, ohne Doppelte.
 *
 * @param {unknown} value Attribut `elements`.
 * @return {string[]} Elemente.
 */
export function safeElements( value ) {
	if ( ! Array.isArray( value ) ) {
		return [ ...DEFAULT_ELEMENTS ];
	}
	return value.filter(
		( element, index ) =>
			ELEMENTS.includes( element ) && value.indexOf( element ) === index
	);
}

/**
 * Element ein- oder ausblenden (neu sichtbare kommen ans Ende).
 *
 * @param {unknown} value   Attribut `elements`.
 * @param {string}  element Element.
 * @param {boolean} visible Sichtbar?
 * @return {string[]} Neue Liste.
 */
export function toggleElement( value, element, visible ) {
	const list = safeElements( value ).filter( ( item ) => item !== element );
	return visible && ELEMENTS.includes( element )
		? [ ...list, element ]
		: list;
}

/**
 * Sichtbares Element um eine Stelle verschieben.
 *
 * @param {unknown} value     Attribut `elements`.
 * @param {string}  element   Element.
 * @param {number}  direction -1 = nach oben, 1 = nach unten.
 * @return {string[]} Neue Liste (unverändert, wenn nicht möglich).
 */
export function moveElement( value, element, direction ) {
	const list = safeElements( value );
	const from = list.indexOf( element );
	const to = from + direction;
	if ( from < 0 || to < 0 || to >= list.length ) {
		return list;
	}
	[ list[ from ], list[ to ] ] = [ list[ to ], list[ from ] ];
	return list;
}

/**
 * Begriffe einer Taxonomie in `taxQuery` setzen (leere Liste entfernt sie).
 *
 * @param {unknown}  taxQuery Attribut.
 * @param {string}   taxonomy Taxonomie.
 * @param {number[]} ids      Begriff-IDs.
 * @return {Object|undefined} Neues Attribut (undefined, wenn leer).
 */
export function setTaxTerms( taxQuery, taxonomy, ids ) {
	const next =
		taxQuery && typeof taxQuery === 'object' && ! Array.isArray( taxQuery )
			? { ...taxQuery }
			: {};
	if ( ids.length ) {
		next[ taxonomy ] = ids;
	} else {
		delete next[ taxonomy ];
	}
	return Object.keys( next ).length ? next : undefined;
}
