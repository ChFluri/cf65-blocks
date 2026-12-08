/**
 * Eigene Icons in der Icon-Bibliothek.
 */
import { renderToString } from '@wordpress/element';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { hasIcon, iconLabel, iconNames, IconSvg, slotProps } from '../library';

describe( 'Eigene Icons', () => {
	beforeEach( () => {
		globalThis.cf65BlocksIcons = {
			'custom-logo': {
				g: 'custom',
				t: 'f',
				l: 'Mein Logo',
				v: '0 -960 960 960',
				e: [
					[ 'path', { d: 'M1 1', 'fill-rule': 'evenodd' } ],
					[ 'script', { d: 'x' } ],
				],
			},
		};
	} );
	afterEach( () => delete globalThis.cf65BlocksIcons );

	it( 'Auswahl und Beschriftung', () => {
		expect( iconNames( 'custom' ) ).toEqual( [ 'custom-logo' ] );
		expect( iconNames( 'custom', 'mein' ) ).toEqual( [ 'custom-logo' ] );
		expect( iconNames( 'general' ) ).not.toContain( 'custom-logo' );
		expect( iconLabel( 'custom-logo' ) ).toBe( 'Mein Logo' );
	} );

	it( 'gleiches SVG wie auf dem Server', () => {
		expect( renderToString( <IconSvg name="custom-logo" /> ) ).toBe(
			'<svg class="cf65-icon" viewBox="0 -960 960 960" aria-hidden="true" focusable="false" fill="currentColor"><path d="M1 1" fill-rule="evenodd"></path></svg>'
		);
	} );

	it( 'Markup bleibt nach dem Löschen gleich', () => {
		const before = slotProps( 'custom-logo' );
		delete globalThis.cf65BlocksIcons;
		expect( hasIcon( 'custom-logo' ) ).toBe( false );
		expect( slotProps( 'custom-logo' ) ).toEqual( before );
		expect( before[ 'data-cf65-icon' ] ).toBe( 'custom-logo' );
		expect( slotProps( 'custom-"x' )[ 'data-cf65-icon' ] ).toBeUndefined();
		expect( slotProps( 'unbekannt' )[ 'data-cf65-icon' ] ).toBeUndefined();
		expect( hasIcon( 'constructor' ) ).toBe( false );
	} );
} );
