// @vitest-environment jsdom

/**
 * Block-Patterns (UMSETZPLAN E22): Das Markup in `patterns/<slug>.html`
 * entsteht aus src/patterns/definitions.js über die `save()`-Funktionen der
 * Blöcke. Weicht eine Datei ab, schlägt der Test fehl; neu erzeugen mit
 * `npm run patterns`. Übersetzte Fassungen entstehen aus den Wörterbüchern in
 * src/patterns/translations als `patterns/<locale>/<slug>.html`.
 */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import * as blocksApi from '@wordpress/blocks';
import { beforeAll, describe, expect, it } from 'vitest';

import countdownMetadata from '../../blocks/countdown/block.json';
import postsMetadata from '../../blocks/posts/block.json';
import tocMetadata from '../../blocks/table-of-contents/block.json';
import { registerDefinitions } from '../../blocks/definitions';
import { withPanels } from '../../extensions/panels/definitions';
import { PATTERNS } from '../definitions';
import enUS from '../translations/en_US';

const { createBlock, getBlockType, parse, registerBlockType, serialize } =
	blocksApi;
const DIR = join( __dirname, '../../../patterns' );

/** Wörterbücher pro Locale (Schlüssel = deutscher Text). */
const LOCALES = { en_US: enUS };

/** Attribute mit sichtbarem Text. */
const TEXT_KEYS = [
	'content',
	'title',
	'period',
	'number',
	'currency',
	'citation',
	'label',
	'alt',
	'caption',
	'address',
	'linkText',
	'moreLabel',
	'lessLabel',
	'closeLabel',
	'buttonText',
];

/**
 * Übersetzt die Texte eines Patterns.
 *
 * @param {Array}                  nodes   Knoten `[ name, attributes, inner ]`.
 * @param {Object<string, string>} dict    Wörterbuch.
 * @param {Set<string>}            missing Sammelt Texte ohne Übersetzung.
 * @return {Array} Übersetzte Knoten.
 */
function translate( nodes, dict, missing ) {
	return nodes.map( ( [ name, attributes = {}, inner = [] ] ) => {
		const copy = { ...attributes };
		for ( const key of TEXT_KEYS ) {
			const value = copy[ key ];
			if ( typeof value !== 'string' || ! /\p{L}/u.test( value ) ) {
				continue;
			}
			if ( Object.hasOwn( dict, value ) ) {
				copy[ key ] = dict[ value ];
			} else {
				missing.add( value );
			}
		}
		return [ name, copy, translate( inner, dict, missing ) ];
	} );
}

beforeAll( () => {
	registerDefinitions( blocksApi );
	// Dynamische Blöcke (nicht in definitions.js): ohne innere Blöcke
	// speichern sie nur den Kommentar.
	for ( const metadata of [
		countdownMetadata,
		postsMetadata,
		tocMetadata,
	] ) {
		registerBlockType( withPanels( metadata ), {
			edit: () => null,
			save: () => null,
		} );
	}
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

	it( 'Beispielseite enthält jeden Block', () => {
		const { blocks } = PATTERNS.find(
			( { slug } ) => slug === 'all-blocks'
		);
		const names = ( nodes ) =>
			nodes.flatMap( ( [ name, , inner = [] ] ) => [
				name,
				...names( inner ),
			] );
		const all = readdirSync( join( __dirname, '../../blocks' ), {
			withFileTypes: true,
		} )
			.filter(
				( entry ) =>
					entry.isDirectory() &&
					existsSync(
						join( entry.parentPath, entry.name, 'block.json' )
					)
			)
			.map( ( { name } ) => `cf65/${ name }` );
		expect( [ ...new Set( names( blocks ) ) ].sort() ).toEqual(
			all.sort()
		);
	} );

	describe.each( Object.entries( LOCALES ) )( '%s', ( locale, dict ) => {
		it( 'jeder Text hat eine Übersetzung', () => {
			const missing = new Set();
			for ( const pattern of PATTERNS ) {
				translate( pattern.blocks, dict, missing );
			}
			expect( [ ...missing ] ).toEqual( [] );
		} );

		it( 'keine unbenutzten Einträge im Wörterbuch', () => {
			const used = new Set();
			const collect = ( nodes ) =>
				nodes.forEach( ( [ , attributes = {}, inner = [] ] ) => {
					TEXT_KEYS.forEach( ( key ) =>
						used.add( attributes[ key ] )
					);
					collect( inner );
				} );
			PATTERNS.forEach( ( pattern ) => collect( pattern.blocks ) );
			expect(
				Object.keys( dict ).filter( ( key ) => ! used.has( key ) )
			).toEqual( [] );
		} );

		it.each( PATTERNS.map( ( pattern ) => [ pattern.slug, pattern ] ) )(
			'%s',
			async ( slug, pattern ) => {
				const markup = patternMarkup( {
					...pattern,
					blocks: translate( pattern.blocks, dict, new Set() ),
				} );
				for ( const block of flatten( parse( markup ) ) ) {
					expect( block.isValid ).toBe( true );
				}
				await expect( markup ).toMatchFileSnapshot(
					join( DIR, locale, `${ slug }.html` )
				);
			}
		);
	} );
} );
