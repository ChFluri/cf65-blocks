/**
 * Vorlagen für das Item-Template: gewöhnliche cf65-Blöcke, deren Werte an
 * den jeweiligen Beitrag gebunden sind (Quelle „Aktueller Beitrag“). Nach
 * dem Einfügen frei änderbar.
 */
import { __ } from '@wordpress/i18n';

const SOURCE = 'current-post';

/**
 * Bindung an ein Kernfeld des Beitrags.
 *
 * @param {string} field Feld (`title`, `permalink`, `featured_image` …).
 * @return {Object} Bindung.
 */
export const binding = ( field ) => ( {
	source: SOURCE,
	provider: 'core',
	field,
} );

/**
 * Platzhalter für Text (Inline-Format „Dynamischer Wert“).
 *
 * @param {string} field Feld.
 * @param {string} label Anzeige im Editor.
 * @return {string} HTML.
 */
export const inline = ( field, label ) =>
	`<span data-cf65-source="${ SOURCE }" data-cf65-provider="core" data-cf65-field="${ field }" class="cf65-dynamic">${ label }</span>`;

const image = () => [
	'cf65/image',
	{ dynamic: { url: binding( 'featured_image' ) } },
];
const title = ( level = 3 ) => [
	'cf65/heading',
	{ level, content: inline( 'title', __( 'Titel', 'cf65-blocks' ) ) },
];
const date = () => [
	'cf65/text',
	{ content: inline( 'date', __( 'Datum', 'cf65-blocks' ) ) },
];
const excerpt = () => [
	'cf65/text',
	{ content: inline( 'excerpt', __( 'Auszug', 'cf65-blocks' ) ) },
];
const button = () => [
	'cf65/button',
	{
		content: __( 'Weiterlesen', 'cf65-blocks' ),
		dynamic: { url: binding( 'permalink' ) },
	},
];

/** @type {Array<{name: string, label: string, blocks: Array}>} */
export const TEMPLATES = [
	{
		name: 'card',
		label: __( 'Karte', 'cf65-blocks' ),
		blocks: [
			[ 'cf65/card', {}, [ image(), title(), excerpt(), button() ] ],
		],
	},
	{
		name: 'simple',
		label: __( 'Titel, Datum, Auszug', 'cf65-blocks' ),
		blocks: [ title(), date(), excerpt() ],
	},
	{
		name: 'title',
		label: __( 'Nur Titel und Link', 'cf65-blocks' ),
		blocks: [ title(), button() ],
	},
];
