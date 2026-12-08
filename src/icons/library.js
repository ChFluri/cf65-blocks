/**
 * Mitgelieferte Icons (includes/Icons/icons.json, erzeugt von bin/icons.mjs)
 * und eigene Icons (Einstellungsseite).
 *
 * Im Editor rendert `IconSvg` dasselbe SVG wie IconLibrary::svg() auf dem
 * Server. Gespeichert wird nur der Platzhalter `IconSlot` (ohne SVG).
 */
import data from '../../includes/Icons/icons.json';
import { IconShapes } from './svg';

export const ICONS = data.icons;
export const SLOT_CLASS = 'cf65-icon-slot';

const NAME = /^[a-z0-9][a-z0-9-]{0,63}$/;
const CUSTOM_PREFIX = 'custom-';

/**
 * Eigene Icons (CustomIcons::editor_data()). Erst beim Aufruf gelesen, weil
 * Block-Skripte vor den Daten geladen sein können.
 *
 * @return {Object} Icons nach Name.
 */
const customIcons = () => globalThis.cf65BlocksIcons ?? {};

/**
 * Ob ein Name zu einem eigenen Icon gehört – auch zu einem gelöschten.
 *
 * @param {unknown} name Icon-Name.
 * @return {boolean} true für `custom-…`.
 */
const isCustomName = ( name ) =>
	typeof name === 'string' &&
	name.startsWith( CUSTOM_PREFIX ) &&
	NAME.test( name );

/**
 * @param {unknown} name Icon-Name.
 * @return {Object|undefined} Icon-Daten.
 */
function getIcon( name ) {
	const icons = isCustomName( name ) ? customIcons() : ICONS;
	return typeof name === 'string' && Object.hasOwn( icons, name )
		? icons[ name ]
		: undefined;
}

/**
 * @param {unknown} name Icon-Name.
 * @return {boolean} true, wenn das Icon existiert.
 */
export function hasIcon( name ) {
	return getIcon( name ) !== undefined;
}

/**
 * Anzeigename eines Icons (Marken: Name, sonst Kennung).
 *
 * @param {string} name Icon-Name.
 * @return {string} Name.
 */
export function iconLabel( name ) {
	return getIcon( name )?.l ?? name;
}

/**
 * Icons einer Gruppe, optional gefiltert.
 *
 * @param {'general'|'brands'|'custom'} group  Gruppe.
 * @param {string}                      [term] Suchbegriff.
 * @return {string[]} Namen.
 */
export function iconNames( group, term = '' ) {
	const query = term.trim().toLowerCase();
	const icons = group === 'custom' ? customIcons() : ICONS;
	return Object.keys( icons ).filter(
		( name ) =>
			icons[ name ].g === group &&
			( ! query ||
				name.includes( query ) ||
				iconLabel( name ).toLowerCase().includes( query ) )
	);
}

/**
 * Inline-SVG eines Icons (dekorativ).
 *
 * @param {Object} props
 * @param {string} props.name Icon-Name.
 * @return {Element|null} SVG.
 */
export function IconSvg( { name } ) {
	const icon = getIcon( name );
	return icon ? <IconShapes icon={ icon } /> : null;
}

/**
 * Attribute des gespeicherten Platzhalters.
 *
 * @param {unknown} name    Icon-Name (leer = vom Elternblock).
 * @param {string}  [label] Beschriftung für Screenreader (leer = dekorativ).
 * @return {Object} Props für `<span>`.
 */
export function slotProps( name, label ) {
	const text = typeof label === 'string' ? label.trim() : '';
	return {
		className: SLOT_CLASS,
		// Eigene Icons unabhängig davon, ob es sie (noch) gibt: Das gespeicherte
		// Markup darf sich durch Löschen nicht ändern.
		'data-cf65-icon':
			isCustomName( name ) || hasIcon( name ) ? name : undefined,
		...( text
			? { role: 'img', 'aria-label': text }
			: { 'aria-hidden': 'true' } ),
	};
}

/**
 * Platzhalter: im Editor mit SVG (`preview`), gespeichert ohne.
 *
 * @param {Object}  props
 * @param {string}  [props.name]    Icon-Name.
 * @param {string}  [props.label]   Beschriftung für Screenreader.
 * @param {string}  [props.preview] Icon für die Vorschau (z. B. vom Elternblock).
 * @param {boolean} [props.edit]    Editor (SVG anzeigen).
 * @return {Element} Platzhalter.
 */
export function IconSlot( { name, label, preview, edit = false } ) {
	return (
		<span { ...slotProps( name, label ) }>
			{ edit && <IconSvg name={ hasIcon( name ) ? name : preview } /> }
		</span>
	);
}
