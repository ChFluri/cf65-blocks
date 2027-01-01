import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import fixtures from '../../../tests/fixtures/css/cases.json';
import { generateCss, SELECTOR_SUFFIX } from '../generator';

describe( 'generateCss (gemeinsame Fälle mit PHP)', () => {
	it.each( fixtures.cases )(
		'$name',
		( { uniqueId, attributes, expected } ) => {
			expect( generateCss( uniqueId, fixtures.map, attributes ) ).toBe(
				expected
			);
		}
	);
} );

describe( 'generateCss (Robustheit)', () => {
	it( 'ignoriert ungültige Map-Einträge', () => {
		const map = [
			null,
			{ attr: 'a', property: 'color;x', type: 'color' },
			{ attr: 'a', property: 'color', type: 'color', selector: '{}' },
			{ attr: 'a', property: 'color', type: 'unknown' },
			{ attr: 'a', property: 'color', type: 'color' },
		];
		expect( generateCss( 'abcd', map, { a: '#fff' } ) ).toBe(
			'.cf65-abcd{color:#fff}'
		);
	} );

	it( 'liefert leeren String bei fehlenden Eingaben', () => {
		expect( generateCss( 'abcd', null, {} ) ).toBe( '' );
		expect( generateCss( 'abcd', [], null ) ).toBe( '' );
	} );
} );

describe( 'Selektoren der Blöcke', () => {
	// Ungültige verwirft der Generator still: Die Einstellung wirkt dann nicht.
	const root = join( __dirname, '../../blocks' );
	const entries = readdirSync( root, { withFileTypes: true } )
		.filter( ( entry ) => entry.isDirectory() )
		.flatMap( ( { name } ) => {
			let json;
			try {
				json = readFileSync( join( root, name, 'block.json' ), 'utf8' );
			} catch {
				return [];
			}
			return ( JSON.parse( json ).supports?.cf65?.styles ?? [] )
				.filter( ( { selector } ) => selector )
				.map( ( { attr, selector } ) => [ name, attr, selector ] );
		} );

	it( 'es gibt welche', () => {
		expect( entries.length ).toBeGreaterThan( 50 );
	} );

	it.each( entries )( '%s: %s', ( name, attr, selector ) => {
		expect( selector ).toMatch( SELECTOR_SUFFIX );
	} );
} );
