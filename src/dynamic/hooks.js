/**
 * React-Hooks für Feldliste und Vorschau.
 */
import { useSelect } from '@wordpress/data';
import { useEffect, useState } from '@wordpress/element';

import { fetchFields, fetchPreview } from './api';
import { CURRENT_POST, normalizeBinding } from './binding';

/**
 * @typedef {Object} AsyncState
 * @property {'idle'|'loading'|'ready'|'error'} status Zustand.
 * @property {unknown}                          value  Ergebnis (bei `ready`).
 */

const IDLE = { status: 'idle', value: null };

/**
 * Lädt ein Promise, sobald sich der Schlüssel ändert.
 *
 * @param {string|null}            key  Schlüssel (null = nichts laden).
 * @param {() => Promise<unknown>} load Liefert ein Promise.
 * @return {AsyncState} Zustand.
 */
function useAsync( key, load ) {
	const [ state, setState ] = useState( IDLE );

	useEffect( () => {
		if ( key === null ) {
			setState( IDLE );
			return undefined;
		}
		let active = true;
		setState( { status: 'loading', value: null } );
		load().then(
			( value ) => active && setState( { status: 'ready', value } ),
			() => active && setState( { status: 'error', value: null } )
		);
		return () => {
			active = false;
		};
		// `load` hängt nur vom Schlüssel ab.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ key ] );

	return state;
}

const TEMPLATE_TYPES = [ 'wp_template', 'wp_template_part' ];
const TEMPLATE_SLUG = /^[a-z0-9_-]{1,100}$/;

/**
 * Slug des Templates, das im Editor bearbeitet wird ('' sonst).
 *
 * @return {string} Slug, z. B. `single-projekt`.
 */
function useTemplateSlug() {
	return useSelect( ( select ) => {
		// Store über den Namen: Ein Import von @wordpress/editor würde in
		// Unit-Tests das ganze Editor-Paket (inkl. viewport) laden.
		const editor = select( 'core/editor' );
		if ( ! TEMPLATE_TYPES.includes( editor?.getCurrentPostType?.() ) ) {
			return '';
		}
		const slug = editor.getCurrentPost?.()?.slug;
		return typeof slug === 'string' && TEMPLATE_SLUG.test( slug )
			? slug
			: '';
	}, [] );
}

/**
 * Felder je Quelle und Provider für einen Ausgabetyp. Im Template-Editor
 * wird der Template-Slug mitgeschickt (z. B. `single-projekt` → Felder von
 * Projekten).
 *
 * @param {string} kind       `image`, `link` oder `text`.
 * @param {string} [postType] Post-Typ.
 * @return {AsyncState} Zustand, `value.providers` bei Erfolg.
 */
export function useDynamicFields( kind, postType = '' ) {
	const template = useTemplateSlug();
	return useAsync( `${ kind }|${ postType }|${ template }`, () =>
		fetchFields( kind, postType, template )
	);
}

/**
 * Vorschauwert einer Bindung im Block-Kontext.
 *
 * @param {Object|undefined} binding Bindung.
 * @param {string}           kind    `image` oder `link`.
 * @param {Object}           context Block-Kontext (`postId`, `postType`).
 * @return {AsyncState} Zustand.
 */
export function useDynamicPreview( binding, kind, context ) {
	const clean = normalizeBinding( binding );
	const postId = Number.isInteger( context?.postId ) ? context.postId : 0;
	const postType =
		typeof context?.postType === 'string' ? context.postType : '';
	// Nur der aktuelle Beitrag hat im Editor einen Wert; andere Quellen
	// (z. B. Archiv-Begriff) erst im Frontend.
	const key =
		clean && clean.source === CURRENT_POST
			? JSON.stringify( [ kind, postId, postType, clean ] )
			: null;

	return useAsync( key, () => fetchPreview( kind, clean, postId, postType ) );
}
