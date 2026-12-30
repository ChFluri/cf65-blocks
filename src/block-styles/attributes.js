/**
 * Block-Stile und „Stile kopieren“: reine Funktionen.
 * `mergeStyle()` ist der Spiegel von BlockStyles::merge_values()
 * (tests/fixtures/styles/merge.json).
 */
import { PANELS } from '../extensions/panels/definitions';

/** Attribut mit der ID des Stils (BlockStyles::ATTRIBUTE). */
export const ATTRIBUTE = 'cf65Style';

/** Name des Datenspeichers (siehe store.js). */
export const STORE = 'cf65-blocks/styles';

/** Aussehen ausserhalb der Style-Map; nur für „Stile kopieren“. */
const COPY_EXTRA = [
	ATTRIBUTE,
	'cf65Dividers',
	'cf65BorderAnimation',
	'styleBlob',
	'shapeType',
	'shapeBlob',
	'shapeGradient',
	'iconGradient',
];

const isObject = ( value ) =>
	typeof value === 'object' && value !== null && ! Array.isArray( value );

/**
 * Mischt Stilwerte ein; der Block gewinnt, bei Werten pro Gerät einzeln.
 *
 * @param {Object}           attributes Attribute des Blocks.
 * @param {Object|undefined} style      Werte des Stils.
 * @return {Object} Attribute (unverändert ohne Stil).
 */
export function mergeStyle( attributes, style ) {
	if ( ! style ) {
		return attributes;
	}
	const merged = { ...attributes };
	for ( const [ attr, value ] of Object.entries( style ) ) {
		const own = attributes[ attr ] ?? null;
		if ( own === null ) {
			merged[ attr ] = value;
		} else if ( isObject( own ) && isObject( value ) ) {
			merged[ attr ] = { ...value, ...own };
		}
	}
	return merged;
}

/**
 * Attribute, die ein Stil enthalten darf (BlockStyles::style_attributes()).
 *
 * @param {Object} blockType Blocktyp.
 * @return {string[]} Attribute.
 */
export function styleAttributes( blockType ) {
	const map = blockType?.supports?.cf65?.styles ?? [];
	return [
		...new Set(
			map
				.filter(
					( { attr, type } ) =>
						type !== 'image' &&
						! ( attr in PANELS.transform.attributes ) &&
						! ( attr in PANELS.overlay.attributes )
				)
				.map( ( { attr } ) => attr )
		),
	];
}

/**
 * @param {Object}   attributes Attribute.
 * @param {string[]} names      Gewünschte.
 * @return {Object} Nur gesetzte Werte.
 */
export function pick( attributes, names ) {
	return Object.fromEntries(
		names
			.filter( ( name ) => ( attributes[ name ] ?? null ) !== null )
			.map( ( name ) => [ name, attributes[ name ] ] )
	);
}

/**
 * @param {string[]} names Attribute.
 * @return {Object} Attribute, die alle Werte entfernen.
 */
export const cleared = ( names ) =>
	Object.fromEntries( names.map( ( name ) => [ name, undefined ] ) );

/**
 * @param {Object} blockType Blocktyp.
 * @return {string[]} Attribute, die „Stile kopieren“ umfasst.
 */
function copyNames( blockType ) {
	return [
		...styleAttributes( blockType ),
		...COPY_EXTRA.filter( ( name ) => name in blockType.attributes ),
	];
}

/**
 * @param {Object} blockType  Blocktyp.
 * @param {Object} attributes Attribute.
 * @return {{name: string, attributes: Object}} Kopie.
 */
export function copyStyles( blockType, attributes ) {
	return {
		name: blockType.name,
		attributes: pick( attributes, copyNames( blockType ) ),
	};
}

/**
 * Attribute zum Einfügen. Gleicher Blocktyp: Aussehen vollständig
 * übernehmen. Anderer Typ: nur, was beide kennen, Übriges bleibt.
 *
 * @param {Object}  blockType Blocktyp des Ziels.
 * @param {unknown} copied    Kopie (aus dem Browser-Speicher).
 * @return {Object|null} Attribute oder null (nichts einzufügen).
 */
export function pasteStyles( blockType, copied ) {
	if ( ! isObject( copied ) || ! isObject( copied.attributes ) ) {
		return null;
	}
	const same = copied.name === blockType.name;
	const names = copyNames( blockType ).filter(
		( name ) => same || name !== ATTRIBUTE
	);
	const values = pick( copied.attributes, names );
	for ( const [ name, value ] of Object.entries( values ) ) {
		const expected = blockType.attributes[ name ]?.type;
		const actual = isObject( value ) ? 'object' : typeof value;
		if ( expected !== actual ) {
			delete values[ name ];
		}
	}
	if ( same ) {
		return { ...cleared( names ), ...values };
	}
	return Object.keys( values ).length ? values : null;
}
