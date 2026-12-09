// @vitest-environment jsdom

/**
 * Block-Patterns (UMSETZPLAN E22): Das Markup in `patterns/<slug>.html`
 * entsteht aus src/patterns/definitions.js über die `save()`-Funktionen der
 * Blöcke. Weicht eine Datei ab, schlägt der Test fehl; neu erzeugen mit
 * `npm run patterns`.
 */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import * as blocksApi from '@wordpress/blocks';
import { beforeAll, describe, expect, it } from 'vitest';

import postsMetadata from '../../blocks/posts/block.json';
import { registerDefinitions } from '../../blocks/definitions';
import { withPanels } from '../../extensions/panels/definitions';
import { PATTERNS } from '../definitions';

const { createBlock, getBlockType, parse, registerBlockType, serialize } =
	blocksApi;
const DIR = join( __dirname, '../../../patterns' );

beforeAll( () => {
	registerDefinitions( blocksApi );
	// Dynamischer Block (nicht in definitions.js): ohne innere Blöcke
	// speichert er nur den Kommentar.
	registerBlockType( withPanels( postsMetadata ), {
		edit: () => null,
		save: () => null,
	} );
} );

/**
 * Baut Blöcke aus Knoten und vergibt fortlaufende IDs.
 *
 * @param {Array}        nodes Knoten `[ name, attributes, inner ]`.
 * @param {() => string} next  Liefert die nächste ID.
 * @return {Array} Blöcke.
 */
function build( nodes, next ) {
	return nodes.map( ( [ name, attributes = {}, inner = [] ] ) => {
		const type = getBlockType( name );
		if ( ! type ) {
			throw new Error( `Unbekannter Block ${ name }` );
		}
		const clean = Object.fromEntries(
			Object.entries( attributes ).filter(
				( [ , value ] ) => value !== undefined
			)
		);
		for ( const key of Object.keys( clean ) ) {
			if ( ! ( key in type.attributes ) ) {
				throw new Error( `${ name }: unbekanntes Attribut ${ key }` );
			}
		}
		const withId =
			'uniqueId' in type.attributes
				? { uniqueId: next(), ...clean }
				: clean;
		return createBlock( name, withId, build( inner, next ) );
	} );
}

/**
 * @param {{prefix: string, blocks: Array}} pattern Pattern.
 * @return {string} Serialisiertes Markup.
 */
export function patternMarkup( pattern ) {
	let count = 0;
	const next = () =>
		`${ pattern.prefix }${ String( ++count ).padStart( 3, '0' ) }`;
	return serialize( build( pattern.blocks, next ) ) + '\n';
}

const flatten = ( list ) =>
	list.flatMap( ( block ) => [ block, ...flatten( block.innerBlocks ) ] );

describe( 'Block-Patterns', () => {
	it( 'Slugs und ID-Kürzel sind eindeutig', () => {
		const slugs = PATTERNS.map( ( { slug } ) => slug );
		const prefixes = PATTERNS.map( ( { prefix } ) => prefix );
		expect( new Set( slugs ).size ).toBe( slugs.length );
		expect( new Set( prefixes ).size ).toBe( prefixes.length );
		for ( const prefix of prefixes ) {
			expect( prefix ).toMatch( /^[a-z][a-z0-9]{2}$/ );
		}
	} );

	it( 'zu jeder Datei gibt es eine Definition', () => {
		const files = readdirSync( DIR )
			.filter( ( file ) => file.endsWith( '.html' ) )
			.map( ( file ) => file.slice( 0, -5 ) )
			.sort();
		expect( files ).toEqual( PATTERNS.map( ( { slug } ) => slug ).sort() );
	} );

	it.each( PATTERNS.map( ( pattern ) => [ pattern.slug, pattern ] ) )(
		'%s',
		async ( slug, pattern ) => {
			const markup = patternMarkup( pattern );

			const blocks = flatten( parse( markup ) ).filter(
				( block ) => block.name !== null
			);
			for ( const block of blocks ) {
				expect( block.name.startsWith( 'cf65/' ) ).toBe( true );
				expect( block.validationIssues ?? [] ).toEqual( [] );
				expect( block.isValid ).toBe( true );
			}

			await expect( markup ).toMatchFileSnapshot(
				join( DIR, `${ slug }.html` )
			);
		}
	);
} );
