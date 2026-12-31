/**
 * Gemeinsames von Editor-Dialog und Sammelumwandlung: Hinweistexte, Icons.
 */
import apiFetch from '@wordpress/api-fetch';
import { __, sprintf } from '@wordpress/i18n';

import { registerIcon } from '../icons/fontawesome';
import { hasIcon } from '../icons/library';

/**
 * @param {{block: string, type: string, value?: string}} note Hinweis.
 * @return {string} Text für den Benutzer.
 */
export function noteText( { block, type, value = '' } ) {
	switch ( type ) {
		case 'unsupported':
			return sprintf(
				/* translators: %s: Blockname. */
				__(
					'%s: noch nicht unterstützt, bleibt unverändert.',
					'cf65-blocks'
				),
				block
			);
		case 'link':
			return sprintf(
				/* translators: 1: Blockname, 2: Adresse. */
				__( '%1$s: Link auf %2$s bitte neu setzen.', 'cf65-blocks' ),
				block,
				value
			);
		case 'buttonIcon':
			return sprintf(
				/* translators: %s: Blockname. */
				__(
					'%s: Das Icon im Button wird nicht übernommen.',
					'cf65-blocks'
				),
				block
			);
		case 'fade':
			return sprintf(
				/* translators: %s: Blockname. */
				__(
					'%s: Die Folien gleiten, statt zu überblenden.',
					'cf65-blocks'
				),
				block
			);
		case 'slides':
			return sprintf(
				/* translators: 1: Blockname, 2: Anzahl Folien. */
				__(
					'%1$s: zeigt eine Folie statt %2$s gleichzeitig.',
					'cf65-blocks'
				),
				block,
				value
			);
		default:
			return sprintf(
				/* translators: 1: Blockname, 2: Name der Einstellung. */
				__(
					'%1$s: Einstellung „%2$s“ wird nicht übernommen.',
					'cf65-blocks'
				),
				block,
				value
			);
	}
}

/**
 * Speichert die Icons, die es noch nicht gibt, als eigene Icons.
 *
 * @param {Object<string, string>} icons Name → SVG.
 * @return {Promise<Object<string, string>>} Geplanter Name → gespeicherter Name.
 */
export async function saveIcons( icons ) {
	const names = {};
	for ( const [ name, svg ] of Object.entries( icons ) ) {
		if ( hasIcon( name ) ) {
			continue;
		}
		const saved = await apiFetch( {
			path: '/cf65-blocks/v1/icons',
			method: 'POST',
			data: { label: name.replace( /^custom-/, '' ), svg },
		} );
		registerIcon( saved.name, saved.icon );
		names[ name ] = saved.name;
	}
	return names;
}

/**
 * Setzt die gespeicherten Icon-Namen ein.
 *
 * @param {Object[]}               nodes Knoten.
 * @param {Object<string, string>} names Geplanter → gespeicherter Name.
 * @return {Object[]} Knoten.
 */
export const renameIcons = ( nodes, names ) =>
	nodes.map( ( node ) => ( {
		...node,
		...( node.attributes?.icon && {
			attributes: {
				...node.attributes,
				icon: names[ node.attributes.icon ] ?? node.attributes.icon,
			},
		} ),
		...( node.inner && { inner: renameIcons( node.inner, names ) } ),
	} ) );
