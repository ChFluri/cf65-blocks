/**
 * Helfer für Bindungen im Block-Attribut `dynamic` (UMSETZPLAN Kap. 3.2).
 *
 * Form: `{ url: { source, provider, field } }`. Die Reihenfolge der Schlüssel
 * entspricht der serverseitigen Normalisierung (includes/Dynamic/Binding),
 * damit das Speichern den Inhalt nicht unnötig umschreibt.
 */

export const CURRENT_POST = 'current-post';
export const CURRENT_TERM = 'current-term';

const ID = /^[a-z][a-z0-9-]{0,31}$/;
const FIELD = /^[A-Za-z0-9_][A-Za-z0-9_.\-]{0,63}$/;

/**
 * @param {unknown} binding Rohwert.
 * @return {{source: string, provider: string, field: string}|null} Bindung oder null.
 */
export function normalizeBinding( binding ) {
	if ( ! binding || typeof binding !== 'object' ) {
		return null;
	}
	const { source, provider, field } = binding;
	if (
		typeof source !== 'string' ||
		typeof provider !== 'string' ||
		typeof field !== 'string' ||
		! ID.test( source ) ||
		! ID.test( provider ) ||
		! FIELD.test( field )
	) {
		return null;
	}
	return { source, provider, field };
}

/**
 * Setzt oder entfernt die Bindung eines Attributs.
 *
 * @param {Object|undefined} dynamic Bisheriges Attribut `dynamic`.
 * @param {string}           attr    Gebundenes Attribut, z. B. `url`.
 * @param {Object|undefined} binding Neue Bindung oder undefined (entfernen).
 * @return {Object|undefined} Neues Attribut `dynamic` (undefined, wenn leer).
 */
export function withBinding( dynamic, attr, binding ) {
	const next = {
		...( dynamic && typeof dynamic === 'object' ? dynamic : {} ),
	};
	const clean = normalizeBinding( binding );
	if ( clean ) {
		next[ attr ] = clean;
	} else {
		delete next[ attr ];
	}
	return Object.keys( next ).length ? next : undefined;
}

/**
 * Wert für das Auswahlfeld (`source|provider:field`).
 *
 * @param {string} source   Quelle.
 * @param {string} provider Provider.
 * @param {string} field    Feld.
 * @return {string} Wert.
 */
export function optionValue( source, provider, field ) {
	return `${ source }|${ provider }:${ field }`;
}

/**
 * Wert für das Auswahlfeld zu einer Bindung.
 *
 * @param {Object|undefined} binding Bindung.
 * @return {string} Wert oder ''.
 */
export function bindingValue( binding ) {
	const clean = normalizeBinding( binding );
	return clean
		? optionValue( clean.source, clean.provider, clean.field )
		: '';
}

/**
 * Bindung aus dem Wert des Auswahlfelds.
 *
 * @param {string} value `source|provider:field`, `provider:field` (Quelle
 *                       „Aktueller Beitrag“) oder ''.
 * @return {Object|undefined} Bindung oder undefined.
 */
export function bindingFromValue( value ) {
	if ( typeof value !== 'string' ) {
		return undefined;
	}
	const bar = value.indexOf( '|' );
	const source = bar > 0 ? value.slice( 0, bar ) : CURRENT_POST;
	const rest = bar > 0 ? value.slice( bar + 1 ) : value;
	const index = rest.indexOf( ':' );
	if ( index <= 0 ) {
		return undefined;
	}
	return (
		normalizeBinding( {
			source,
			provider: rest.slice( 0, index ),
			field: rest.slice( index + 1 ),
		} ) ?? undefined
	);
}
