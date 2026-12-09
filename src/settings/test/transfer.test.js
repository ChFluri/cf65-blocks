import { describe, expect, it } from 'vitest';

import {
	blockScope,
	exportFileName,
	FORMAT,
	readExport,
	setBlockCss,
} from '../transfer';

const AREAS = [ 'global', 'styles', 'icons', 'roles', 'blockCss', 'options' ];

describe( 'Block-CSS', () => {
	it( 'Selektor des Blocktyps', () => {
		expect( blockScope( 'cf65/heading' ) ).toBe( '.wp-block-cf65-heading' );
		expect( blockScope( 'cf65/accordion-item' ) ).toBe(
			'.wp-block-cf65-accordion-item'
		);
	} );

	it( 'setzt und entfernt Einträge', () => {
		let config = setBlockCss( undefined, 'cf65/text', 'a{top:0}' );
		expect( config ).toEqual( { 'cf65/text': 'a{top:0}' } );
		config = setBlockCss( config, 'cf65/heading', '& {}' );
		config = setBlockCss( config, 'cf65/text', ' \n ' );
		expect( config ).toEqual( { 'cf65/heading': '& {}' } );
	} );
} );

describe( 'Import/Export', () => {
	it( 'Dateiname mit Datum', () => {
		expect( exportFileName( new Date( 2026, 0, 5 ) ) ).toBe(
			'cf65-blocks-einstellungen-2026-01-05.json'
		);
	} );

	it( 'liest Bereiche in fester Reihenfolge', () => {
		const text = JSON.stringify( {
			format: FORMAT,
			version: 1,
			areas: { roles: {}, boese: {}, global: {} },
		} );
		expect( readExport( text, AREAS ).areas ).toEqual( [
			'global',
			'roles',
		] );
	} );

	it( 'meldet ungültige Dateien', () => {
		const file = ( data ) => JSON.stringify( { format: FORMAT, ...data } );
		expect( readExport( '{x', AREAS ) ).toEqual( { error: 'json' } );
		expect( readExport( 'null', AREAS ) ).toEqual( { error: 'format' } );
		expect(
			readExport( JSON.stringify( { format: 'x', areas: {} } ), AREAS )
		).toEqual( { error: 'format' } );
		expect(
			readExport( file( { version: 1, areas: [] } ), AREAS )
		).toEqual( { error: 'format' } );
		expect(
			readExport( file( { version: 2, areas: { global: {} } } ), AREAS )
		).toEqual( { error: 'version' } );
		expect(
			readExport( file( { version: 1, areas: { boese: {} } } ), AREAS )
		).toEqual( { error: 'empty' } );
	} );
} );
