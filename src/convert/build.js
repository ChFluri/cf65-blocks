/**
 * Umwandlung auf Markup-Ebene: Markup → Blöcke des Editors.
 */
import {
	createBlock,
	getBlockType,
	parse,
	registerBlockType,
	serialize,
	setUnregisteredTypeHandlerName,
} from '@wordpress/blocks';
import { parse as parseRaw } from '@wordpress/block-serialization-default-parser';

import { RawHTML } from '@wordpress/element';

import { generateUniqueId } from '../extensions/unique-id';
import { convertGreenshift, PREFIX as GREENSHIFT } from './greenshift';
import { convertStackable, PREFIX as STACKABLE } from './stackable';

/** Plugins, deren Blöcke sich umwandeln lassen. */
const PREFIXES = [ STACKABLE, GREENSHIFT ];

/**
 * @param {string|null|undefined} name Blockname.
 * @return {boolean} Ob der Block umgewandelt werden kann.
 */
const isForeign = ( name ) =>
	PREFIXES.some( ( prefix ) => name?.startsWith( prefix ) );

/** Icon-Name zu einem SVG: gleicher Inhalt, gleicher Name. */
const ICON_PREFIXES = {
	[ STACKABLE ]: 'custom-stackable-',
	[ GREENSHIFT ]: 'custom-greenshift-',
};

/**
 * @param {string} markup Gespeichertes Markup.
 * @return {boolean} Ob Blöcke von Stackable oder Greenshift enthalten sind.
 */
export const hasForeign = ( markup ) =>
	PREFIXES.some( ( prefix ) => markup.includes( `<!-- wp:${ prefix }` ) );

/**
 * Kurze, stabile Kennung (FNV-1a mit zwei Startwerten).
 *
 * @param {string} text Text.
 * @return {string} 16 Hex-Ziffern.
 */
export function hash( text ) {
	return [ 0x811c9dc5, 0x01000193 ]
		.map( ( seed ) => {
			let value = seed;
			for ( let i = 0; i < text.length; i++ ) {
				// eslint-disable-next-line no-bitwise
				value = Math.imul( value ^ text.charCodeAt( i ), 0x01000193 );
			}
			// eslint-disable-next-line no-bitwise
			return ( value >>> 0 ).toString( 16 ).padStart( 8, '0' );
		} )
		.join( '' );
}

/**
 * Markup eines Blocks, der unverändert bleibt; umgewandelte Kindblöcke
 * werden an ihrer Stelle eingesetzt.
 *
 * @param {Object}   raw     Geparster Block.
 * @param {string[]} [inner] Markup der Kindblöcke.
 * @return {string} Markup.
 */
function rawMarkup( raw, inner ) {
	const list =
		inner ??
		( raw.innerBlocks ?? [] ).map( ( block ) => rawMarkup( block ) );
	let index = 0;
	const content = ( raw.innerContent ?? [] )
		.map( ( part ) => part ?? list[ index++ ] )
		.join( '' );
	if ( ! raw.blockName ) {
		return content;
	}
	const name = raw.blockName.replace( /^core\//, '' );
	const attributes = Object.keys( raw.attrs ?? {} ).length
		? // Gleiche Maskierung wie `serializeAttributes()` in WordPress.
			JSON.stringify( raw.attrs )
				.replaceAll( '\\\\', '\\u005c' )
				.replaceAll( '--', '\\u002d\\u002d' )
				.replaceAll( '<', '\\u003c' )
				.replaceAll( '>', '\\u003e' )
				.replaceAll( '&', '\\u0026' )
				.replaceAll( '\\"', '\\u0022' ) + ' '
		: '';
	return content
		? `<!-- wp:${ name } ${ attributes }-->${ content }<!-- /wp:${ name } -->`
		: `<!-- wp:${ name } ${ attributes }/-->`;
}

/**
 * @param {Object} node Knoten aus `convertStackable()`.
 * @return {Object[]} Blöcke.
 */
function toBlocks( node ) {
	if ( node.name ) {
		return [
			createBlock(
				node.name,
				node.attributes,
				node.inner.flatMap( toBlocks )
			),
		];
	}
	const inner = node.inner?.map( ( child ) =>
		serialize( toBlocks( child ) )
	);
	return parse( rawMarkup( node.raw, inner ) );
}

/** Textblöcke, die ohne Text nichts anzeigen. */
const TEXT_BLOCKS = [ 'text', 'heading', 'subtitle' ].flatMap( ( name ) =>
	PREFIXES.map( ( prefix ) => prefix + name )
);

/**
 * @param {string} html Gespeichertes HTML eines Blocks.
 * @return {string} Text ohne Styles und Leerraum am Rand.
 */
function visibleText( html ) {
	const { body } = new globalThis.DOMParser().parseFromString(
		`<body>${ html }`,
		'text/html'
	);
	body.querySelectorAll( 'style' ).forEach( ( style ) => style.remove() );
	return body.textContent.trim();
}

/**
 * Ob alle Blöcke, die umgewandelt werden, leere Textblöcke sind, z. B. Überreste in einem
 * Post-Typ, dessen Editor-Inhalt nie angezeigt wird.
 *
 * @param {Object[]} blocks Geparste Blöcke.
 * @return {boolean} true ohne sichtbaren Inhalt.
 */
const isEmptyContent = ( blocks ) =>
	blocks.every( ( { blockName, innerBlocks = [], innerHTML } ) =>
		isForeign( blockName )
			? TEXT_BLOCKS.includes( blockName ) && ! visibleText( innerHTML )
			: isEmptyContent( innerBlocks )
	);

/**
 * Teilt die Blöcke der obersten Ebene in Abschnitte pro Plugin.
 *
 * @param {Object[]} raw Geparste Blöcke.
 * @return {{prefix: string, blocks: Object[]}[]} Abschnitte.
 */
function runs( raw ) {
	const contains = ( { blockName, innerBlocks = [] } ) =>
		blockName?.startsWith( GREENSHIFT ) || innerBlocks.some( contains );
	const result = [];
	for ( const block of raw ) {
		const prefix = contains( block ) ? GREENSHIFT : STACKABLE;
		if ( result.at( -1 )?.prefix !== prefix ) {
			result.push( { prefix, blocks: [] } );
		}
		result.at( -1 ).blocks.push( block );
	}
	return result;
}

/**
 * @param {string} markup  Gespeichertes Markup.
 * @param {string} [theme] Kürzel des Themes der Website.
 * @return {{nodes: Object[], notes: Object[], icons: Object<string, string>, count: number, empty: boolean}}
 * Knoten, Hinweise, benötigte Icons (Name → SVG), Anzahl Blöcke, die
 * ersetzt werden, und ob sie alle ohne sichtbaren Inhalt sind.
 */
export function analyse(
	markup,
	theme = globalThis.window?.cf65BlocksConfig?.theme
) {
	const icons = {};
	const raw = parseRaw( markup ).filter(
		( block ) => block.blockName || block.innerHTML.trim()
	);
	const register = ( prefix ) => ( svg ) => {
		const name = ICON_PREFIXES[ prefix ] + hash( svg );
		icons[ name ] = svg;
		return name;
	};
	const nodes = [];
	const notes = [];
	for ( const { prefix, blocks } of runs( raw ) ) {
		const result =
			prefix === GREENSHIFT
				? convertGreenshift( blocks, register( prefix ), theme )
				: convertStackable( blocks, register( prefix ), theme );
		nodes.push( ...result.nodes );
		notes.push( ...result.notes );
	}
	const total = ( list ) =>
		list.reduce(
			( sum, block ) =>
				sum +
				( isForeign( block.blockName ) ? 1 : 0 ) +
				total( block.innerBlocks ?? [] ),
			0
		);
	const left = ( list ) =>
		list.reduce(
			( sum, node ) =>
				sum +
				( node.raw && ! node.inner
					? total( [ node.raw ] )
					: left( node.inner ?? [] ) ),
			0
		);
	return {
		nodes,
		notes,
		icons,
		count: total( raw ) - left( nodes ),
		empty: isEmptyContent( raw ),
	};
}

/**
 * @param {Object[]} nodes Knoten aus `analyse()`.
 * @return {Object[]} Blöcke des Editors.
 */
export const buildBlocks = ( nodes ) => nodes.flatMap( toBlocks );

/** Trägt unveränderten Inhalt durch `serialize()`, ohne ihn zu lesen. */
const RAW_BLOCK = 'cf65-convert/raw';

function toMarkupBlock( node ) {
	if ( node.name ) {
		const hasId = 'uniqueId' in getBlockType( node.name ).attributes;
		return createBlock(
			node.name,
			{
				...node.attributes,
				// Im Editor vergibt sie der Block beim ersten Anzeigen.
				...( hasId && { uniqueId: generateUniqueId() } ),
			},
			node.inner.map( toMarkupBlock )
		);
	}
	return createBlock( RAW_BLOCK, {
		content: rawMarkup(
			node.raw,
			node.inner?.map( ( child ) => serialize( toMarkupBlock( child ) ) )
		),
	} );
}

/**
 * Markup ohne Editor (Sammelumwandlung). Blöcke anderer Plugins sind dort
 * nicht registriert; ihr Markup wird deshalb nur durchgereicht. Nicht im
 * Editor verwenden: Die Seite braucht dafür einen eigenen Auffangblock.
 *
 * @param {Object[]} nodes Knoten aus `analyse()`.
 * @return {string} Markup.
 */
export function buildMarkup( nodes ) {
	if ( ! getBlockType( RAW_BLOCK ) ) {
		registerBlockType( RAW_BLOCK, {
			apiVersion: 3,
			title: 'Raw',
			category: 'text',
			attributes: { content: { type: 'string' } },
			supports: { className: false, customClassName: false },
			edit: () => null,
			save: ( { attributes } ) => (
				<RawHTML>{ attributes.content }</RawHTML>
			),
		} );
	}
	setUnregisteredTypeHandlerName( RAW_BLOCK );
	return serialize( nodes.map( toMarkupBlock ) );
}
