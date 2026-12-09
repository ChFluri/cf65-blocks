/**
 * Font Awesome in der Icon-Auswahl (FontAwesome.php): Suche über die eigene
 * REST-Route, gewählte Icons werden als eigene Icons gespeichert.
 */
import { __ } from '@wordpress/i18n';
import { addQueryArgs } from '@wordpress/url';

const PATH = '/cf65-blocks/v1/fontawesome';

/** Angebotene Stile: Schlüssel → Familie und Stil der API. */
export const FA_STYLES = [
	{
		key: 'classic-solid',
		label: __( 'Solid', 'cf65-blocks' ),
		family: 'classic',
		style: 'solid',
	},
	{
		key: 'classic-regular',
		label: __( 'Regular', 'cf65-blocks' ),
		family: 'classic',
		style: 'regular',
	},
	{
		key: 'classic-light',
		label: __( 'Light', 'cf65-blocks' ),
		family: 'classic',
		style: 'light',
	},
	{
		key: 'classic-thin',
		label: __( 'Thin', 'cf65-blocks' ),
		family: 'classic',
		style: 'thin',
	},
	{
		key: 'duotone-solid',
		label: __( 'Duotone', 'cf65-blocks' ),
		family: 'duotone',
		style: 'solid',
	},
	{
		key: 'sharp-solid',
		label: __( 'Sharp Solid', 'cf65-blocks' ),
		family: 'sharp',
		style: 'solid',
	},
	{
		key: 'sharp-regular',
		label: __( 'Sharp Regular', 'cf65-blocks' ),
		family: 'sharp',
		style: 'regular',
	},
	{
		key: 'sharp-light',
		label: __( 'Sharp Light', 'cf65-blocks' ),
		family: 'sharp',
		style: 'light',
	},
	{
		key: 'sharp-thin',
		label: __( 'Sharp Thin', 'cf65-blocks' ),
		family: 'sharp',
		style: 'thin',
	},
	{
		key: 'sharp-duotone-solid',
		label: __( 'Sharp Duotone', 'cf65-blocks' ),
		family: 'sharp-duotone',
		style: 'solid',
	},
	{
		key: 'classic-brands',
		label: __( 'Marken', 'cf65-blocks' ),
		family: 'classic',
		style: 'brands',
	},
];

/**
 * @return {boolean} Font Awesome ist verbunden und für diese Person nutzbar.
 */
export const fontAwesomeEnabled = () =>
	globalThis.cf65BlocksConfig?.fontAwesome === true;

/**
 * @param {string} key Schlüssel aus FA_STYLES.
 * @return {Object} Stil (Standard: Solid).
 */
export const faStyle = ( key ) =>
	FA_STYLES.find( ( item ) => item.key === key ) ?? FA_STYLES[ 0 ];

/**
 * @param {string} term Suchbegriff.
 * @param {string} key  Stil.
 * @param {number} page Seite.
 * @return {string|null} Pfad der Suche oder null (Begriff zu kurz).
 */
export function searchPath( term, key, page = 1 ) {
	const query = term.trim().slice( 0, 100 );
	if ( query.length < 2 ) {
		return null;
	}
	const { family, style } = faStyle( key );
	return addQueryArgs( `${ PATH }/search`, { query, family, style, page } );
}

/**
 * @param {string} id  Name bei Font Awesome.
 * @param {string} key Stil.
 * @return {{path: string, method: string, data: Object}} Anfrage zum Übernehmen.
 */
export function addRequest( id, key ) {
	const { family, style } = faStyle( key );
	return {
		path: `${ PATH }/icons`,
		method: 'POST',
		data: { id, family, style },
	};
}

/**
 * Macht ein neu gespeichertes Icon im Editor sofort verfügbar.
 *
 * @param {string} name Name (`custom-fa-…`).
 * @param {Object} icon Icon-Daten.
 */
export function registerIcon( name, icon ) {
	globalThis.cf65BlocksIcons = {
		...( globalThis.cf65BlocksIcons ?? {} ),
		[ name ]: icon,
	};
}
