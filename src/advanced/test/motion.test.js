import { describe, expect, it } from 'vitest';

import fixtures from '../../../tests/fixtures/motion/cases.json';
import { formatNumber, motionOutput, sanitizeMotion } from '../motion';

describe( 'Motion (gemeinsame Fälle mit PHP)', () => {
	it.each( fixtures.cases )( '$name', ( { input, sanitized, output } ) => {
		expect( sanitizeMotion( input ) ).toEqual( sanitized );
		const result = motionOutput( input );
		expect(
			result ? { classes: result.classes, style: result.style } : null
		).toEqual( output );
	} );
} );

describe( 'Motion: Hilfen', () => {
	it( 'formatiert Zahlen wie PHP', () => {
		expect( formatNumber( 0.8 ) ).toBe( '0.8' );
		expect( formatNumber( 2 ) ).toBe( '2' );
		expect( formatNumber( -0.0001 ) ).toBe( '0' );
		expect( formatNumber( 1.23456 ) ).toBe( '1.235' );
		expect( formatNumber( Number.NaN ) ).toBe( '0' );
	} );

	it( 'liefert die Variablen auch als Objekt (Editor-Vorschau)', () => {
		expect(
			motionOutput( { type: 'entrance', preset: 'fade' } ).vars
		).toEqual( {
			'--cf65-m-opacity': '0',
		} );
	} );
} );
