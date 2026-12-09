import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import fixtures from '../../../tests/fixtures/advanced/custom-css.json';
import {
	appendRule,
	blockSelectors,
	convertCss,
	convertScopedCss,
	MAX_BYTES,
} from '../custom-css';

describe( 'Eigenes CSS (gemeinsame Fälle mit PHP)', () => {
	it.each( fixtures.cases )( '$name', ( { input, css } ) => {
		expect( convertCss( 'abcd1234', input ).css ).toBe( css );
	} );
} );

describe( 'convertCss', () => {
	it( 'ohne gültige Block-ID keine Ausgabe', () => {
		expect( convertCss( 'x}y', 'a{top:0}' ).css ).toBe( '' );
		expect( convertCss( undefined, 'a{top:0}' ).css ).toBe( '' );
	} );

	it( 'begrenzt die Länge in Bytes', () => {
		const rule = 'a{top:0}';
		const fill = ( char, count ) =>
			`/*${ char.repeat( count ) }*/${ rule }`;
		const rest = MAX_BYTES - rule.length - 4;
		expect( convertCss( 'abcd1234', fill( 'x', rest ) ).css ).not.toBe(
			''
		);
		expect( convertCss( 'abcd1234', fill( 'ö', rest ) ) ).toMatchObject( {
			css: '',
			invalid: true,
		} );
	} );

	it( 'meldet ignorierte Teile', () => {
		expect(
			convertCss(
				'abcd1234',
				'@import "x"; a{top:0;background:url(//e.test)} & + p{top:0} b{'
			).ignored
		).toEqual( [
			'@import "x";',
			'background:url(//e.test)',
			'& + p',
			'b{',
		] );
		expect( convertCss( 'abcd1234', '& { top: 0; }\n' ).ignored ).toEqual(
			[]
		);
	} );
} );

describe( 'convertScopedCss', () => {
	it( 'begrenzt auf einen festen Selektor (CSS pro Blocktyp)', () => {
		expect(
			convertScopedCss(
				'.wp-block-cf65-heading',
				'& { margin: 0 } a:hover { color: red } & + p { top: 0 }'
			)
		).toEqual( {
			css: '.wp-block-cf65-heading{margin:0}.wp-block-cf65-heading a:hover{color:red}',
			ignored: [ '& + p' ],
			invalid: false,
		} );
		expect( convertScopedCss( '.x', '' ).css ).toBe( '' );
	} );
} );

describe( 'appendRule', () => {
	it( 'hängt eine Regel an, Schreibposition zwischen den Klammern', () => {
		const first = appendRule( undefined, '&' );
		expect( first.css ).toBe( '& {\n\t\n}\n' );
		const second = appendRule( first.css, '.t' );
		expect( second.css ).toBe( '& {\n\t\n}\n\n.t {\n\t\n}\n' );
		expect( second.css.slice( second.caret ) ).toBe( '\n}\n' );
	} );
} );

/**
 * @param {string} dir     Ordner.
 * @param {RegExp} pattern Dateinamen.
 * @return {string} Inhalt aller Dateien.
 */
const sources = ( dir, pattern ) =>
	readdirSync( dir, { recursive: true } )
		.filter( ( file ) => pattern.test( file ) )
		.map( ( file ) => readFileSync( join( dir, file ), 'utf8' ) )
		.join( '\n' );

describe( 'Selektorlisten in block.json', () => {
	const blocks = join( 'src', 'blocks' );
	// Klassen, die es im Markup gibt (save, Renderer, Block-Grundklasse).
	const markup =
		sources( blocks, /(?:save|edit)\.js$/ ) +
		sources( 'includes', /\.php$/ ) +
		sources( join( 'src', 'icons' ), /\.js$/ );

	for ( const slug of readdirSync( blocks ) ) {
		let metadata;
		try {
			metadata = JSON.parse(
				readFileSync( join( blocks, slug, 'block.json' ), 'utf8' )
			);
		} catch {
			continue;
		}
		for ( const { label, selector } of blockSelectors( metadata ) ) {
			it( `${ slug }: ${ label } (${ selector })`, () => {
				expect(
					convertCss( 'abcd1234', `${ selector }{top:0}` ).css
				).toBe( `.cf65-abcd1234 ${ selector }{top:0}` );
				for ( const [ , name ] of selector.matchAll(
					/\.cf65-([a-z_-]+)/g
				) ) {
					const isBlock = readdirSync( blocks ).includes( name );
					expect(
						isBlock || markup.includes( `cf65-${ name }` )
					).toBe( true );
				}
			} );
		}
	}
} );
