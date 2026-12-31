import { describe, expect, it } from 'vitest';

import { sanitizeFilter, sanitizeShadow } from '../../security/sanitize';
import {
	CUSTOM_SHADOW,
	FILTER_PRESETS,
	formatFilter,
	formatShadow,
	formatTextShadow,
	parseFilter,
	parseShadow,
	SHADOW_PRESETS,
} from '../effect-values';

describe( 'Schatten und Filter', () => {
	it( 'Voreinstellungen sind erlaubte Werte', () => {
		expect( SHADOW_PRESETS.map( sanitizeShadow ) ).toEqual(
			SHADOW_PRESETS
		);
		expect( FILTER_PRESETS.map( sanitizeFilter ) ).toEqual(
			FILTER_PRESETS
		);
	} );

	it( 'Schatten zerlegen und zusammensetzen', () => {
		const text = formatShadow( CUSTOM_SHADOW );
		expect( sanitizeShadow( text ) ).toBe( text );
		expect( parseShadow( text ) ).toEqual( CUSTOM_SHADOW );
		expect( parseShadow( 'inset 0 -2px #0000000d' ) ).toEqual( {
			x: '0',
			y: '-2px',
			blur: '0px',
			spread: '0px',
			color: '#0000000d',
			inset: true,
		} );
		expect( parseShadow( '0 1px var(--c)' ).color ).toBe( 'var(--c)' );
		expect( parseShadow( '0 1px #000, 0 2px #000' ) ).toBeNull();
		expect( parseShadow( 'none' ) ).toBeNull();
		expect( parseShadow( undefined ) ).toBeNull();
	} );

	it( 'Textschatten ohne Ausdehnung und „nach innen“', () => {
		const text = formatTextShadow( { ...CUSTOM_SHADOW, inset: true } );
		expect( text ).toBe( '0px 6px 20px rgba(0,0,0,0.2)' );
		expect( sanitizeShadow( text ) ).toBe( text );
		expect( formatTextShadow( parseShadow( text ) ) ).toBe( text );
	} );

	it( 'Filter zerlegen und zusammensetzen', () => {
		const values = { brightness: 0.7, 'hue-rotate': 90, blur: 2.5 };
		const text = 'brightness(0.7) hue-rotate(90deg) blur(2.5px)';
		expect( formatFilter( { ...values, sepia: 0 } ) ).toBe( text );
		expect( parseFilter( text ) ).toEqual( values );
		expect( parseFilter( 'contrast(130%)' ) ).toEqual( { contrast: 1.3 } );
		expect( sanitizeFilter( formatFilter( {} ) ) ).toBe( 'brightness(1)' );
	} );
} );
