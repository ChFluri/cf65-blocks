import { describe, expect, it } from 'vitest';

import {
	DEFAULT_ELEMENTS,
	formatIds,
	moveElement,
	parseIds,
	queryAttributes,
	safeElements,
	setTaxTerms,
	toggleElement,
} from '../query';

describe( 'posts/query', () => {
	it( 'nimmt nur Abfrage-Attribute', () => {
		expect(
			queryAttributes( {
				postType: 'page',
				perPage: 3,
				layout: 'list',
				uniqueId: 'abc',
			} )
		).toEqual( { postType: 'page', perPage: 3 } );
	} );

	it( 'liest IDs aus Text', () => {
		expect( parseIds( '12, 7 30;12 x -3 0 4.5' ) ).toEqual( [ 12, 7, 30 ] );
		expect( parseIds( '' ) ).toEqual( [] );
		expect( parseIds( undefined ) ).toEqual( [] );
		expect( formatIds( [ 1, 2 ] ) ).toBe( '1, 2' );
		expect( formatIds( null ) ).toBe( '' );
	} );

	it( 'bereinigt Elemente', () => {
		expect( safeElements( undefined ) ).toEqual( DEFAULT_ELEMENTS );
		expect( safeElements( [ 'title', 'x', 'title', 'image' ] ) ).toEqual( [
			'title',
			'image',
		] );
		expect( safeElements( [] ) ).toEqual( [] );
	} );

	it( 'blendet Elemente ein und aus', () => {
		expect( toggleElement( [ 'title' ], 'author', true ) ).toEqual( [
			'title',
			'author',
		] );
		expect(
			toggleElement( [ 'title', 'author' ], 'title', false )
		).toEqual( [ 'author' ] );
		expect( toggleElement( [ 'title' ], 'bogus', true ) ).toEqual( [
			'title',
		] );
	} );

	it( 'verschiebt Elemente', () => {
		expect( moveElement( [ 'a', 'title', 'date' ], 'date', -1 ) ).toEqual( [
			'date',
			'title',
		] );
		expect( moveElement( [ 'title', 'date' ], 'title', 1 ) ).toEqual( [
			'date',
			'title',
		] );
		expect( moveElement( [ 'title', 'date' ], 'title', -1 ) ).toEqual( [
			'title',
			'date',
		] );
		expect( moveElement( [ 'title' ], 'image', 1 ) ).toEqual( [ 'title' ] );
	} );

	it( 'setzt Begriffe pro Taxonomie', () => {
		expect( setTaxTerms( undefined, 'category', [ 3 ] ) ).toEqual( {
			category: [ 3 ],
		} );
		expect(
			setTaxTerms( { category: [ 3 ], post_tag: [ 1 ] }, 'category', [] )
		).toEqual( { post_tag: [ 1 ] } );
		expect( setTaxTerms( { category: [ 3 ] }, 'category', [] ) ).toBe(
			undefined
		);
		expect( setTaxTerms( [ 1 ], 'category', [ 2 ] ) ).toEqual( {
			category: [ 2 ],
		} );
	} );
} );
