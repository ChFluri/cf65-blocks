import { afterEach, describe, expect, it } from 'vitest';

import {
	addRequest,
	FA_STYLES,
	faStyle,
	fontAwesomeEnabled,
	registerIcon,
	searchPath,
} from '../fontawesome';
import { hasIcon, iconLabel } from '../library';

describe( 'Font Awesome', () => {
	afterEach( () => {
		delete globalThis.cf65BlocksConfig;
		delete globalThis.cf65BlocksIcons;
	} );

	it( 'nur aktiv, wenn der Server es meldet', () => {
		expect( fontAwesomeEnabled() ).toBe( false );
		globalThis.cf65BlocksConfig = { fontAwesome: true };
		expect( fontAwesomeEnabled() ).toBe( true );
	} );

	it( 'Stile mit eindeutigen Schlüsseln, Standard Solid', () => {
		const keys = FA_STYLES.map( ( { key } ) => key );
		expect( new Set( keys ).size ).toBe( keys.length );
		expect( faStyle( 'unbekannt' ) ).toMatchObject( {
			family: 'classic',
			style: 'solid',
		} );
	} );

	it( 'Suchpfad erst ab zwei Zeichen', () => {
		expect( searchPath( ' h ', 'classic-solid' ) ).toBeNull();
		expect( searchPath( 'house', 'sharp-duotone-solid', 2 ) ).toBe(
			'/cf65-blocks/v1/fontawesome/search?query=house&family=sharp-duotone&style=solid&page=2'
		);
	} );

	it( 'Anfrage zum Übernehmen', () => {
		expect( addRequest( 'house', 'classic-brands' ) ).toEqual( {
			path: '/cf65-blocks/v1/fontawesome/icons',
			method: 'POST',
			data: { id: 'house', family: 'classic', style: 'brands' },
		} );
	} );

	it( 'neues Icon ist sofort verfügbar', () => {
		expect( hasIcon( 'custom-fa-fas-house' ) ).toBe( false );
		registerIcon( 'custom-fa-fas-house', {
			g: 'custom',
			t: 'f',
			l: 'House',
			v: '0 0 512 512',
			e: [ [ 'path', { d: 'M1 1' } ] ],
		} );
		expect( hasIcon( 'custom-fa-fas-house' ) ).toBe( true );
		expect( iconLabel( 'custom-fa-fas-house' ) ).toBe( 'House' );
	} );
} );
