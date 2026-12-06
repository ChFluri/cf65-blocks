import { describe, expect, it } from 'vitest';

import fixtures from '../../../tests/fixtures/advanced/icon-style.json';
import { gradientLine, iconStyleOutput, sanitizeGradient } from '../icon-style';
import { blobUrl } from '../shapes';

const expand = ( style ) =>
	style.replace( /%(blob-\d+)%/g, ( match, name ) => blobUrl( name ) );

describe( 'Icon-Gestaltung (gemeinsame Fälle mit PHP)', () => {
	it.each( fixtures.cases )( '$name', ( { attributes, classes, style } ) => {
		const output = iconStyleOutput( attributes );
		expect( output.classes ).toEqual( classes );
		expect( output.style ).toBe( expand( style ) );
	} );

	it.each( fixtures.lines )( 'Verlaufslinie $angle°', ( { angle, line } ) => {
		expect( gradientLine( angle ) ).toEqual( line );
	} );

	it.each( fixtures.gradients )( 'Verlauf %#', ( { input, output } ) => {
		expect( sanitizeGradient( input ) ).toEqual( output );
	} );

	it( 'liefert die Daten für das Verlaufs-SVG', () => {
		expect(
			iconStyleOutput( {
				uniqueId: 'abc123',
				iconGradient: { from: '#f00', to: '#00f', angle: 90 },
			} ).iconGradient
		).toEqual( {
			id: 'cf65-ig-abc123',
			x1: '0%',
			y1: '50%',
			x2: '100%',
			y2: '50%',
			from: '#f00',
			to: '#00f',
		} );
	} );
} );
