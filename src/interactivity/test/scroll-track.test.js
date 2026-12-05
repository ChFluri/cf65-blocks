import { describe, expect, it } from 'vitest';

import { nearestIndex, offsetTo, scrollEdges } from '../scroll-track';

const rect = ( left, width ) => ( { left, right: left + width } );

describe( 'nearestIndex', () => {
	it( 'findet das Element in der Mitte', () => {
		const track = rect( 0, 300 );
		const items = [ rect( -300, 300 ), rect( 10, 300 ), rect( 320, 300 ) ];
		expect( nearestIndex( track, items ) ).toBe( 1 );
	} );

	it( 'nimmt bei Gleichstand das erste und bei leerer Liste 0', () => {
		expect(
			nearestIndex( rect( 0, 100 ), [
				rect( -50, 100 ),
				rect( 50, 100 ),
			] )
		).toBe( 0 );
		expect( nearestIndex( rect( 0, 100 ), [] ) ).toBe( 0 );
	} );
} );

describe( 'offsetTo', () => {
	it( 'misst ab dem Anfang (LTR links, RTL rechts)', () => {
		const track = rect( 100, 400 );
		const item = rect( 600, 400 );
		expect( offsetTo( track, item ) ).toBe( 500 );
		expect( offsetTo( track, rect( -300, 400 ), true ) ).toBe( -400 );
	} );
} );

describe( 'scrollEdges', () => {
	it( 'erkennt Anfang, Mitte und Ende', () => {
		expect( scrollEdges( 0, 1000, 400 ) ).toEqual( {
			start: true,
			end: false,
		} );
		expect( scrollEdges( 300, 1000, 400 ) ).toEqual( {
			start: false,
			end: false,
		} );
		expect( scrollEdges( 599.5, 1000, 400 ) ).toEqual( {
			start: false,
			end: true,
		} );
	} );

	it( 'rechnet mit negativem scrollLeft bei RTL', () => {
		expect( scrollEdges( -600, 1000, 400 ).end ).toBe( true );
	} );

	it( 'passt der Inhalt hinein, ist beides wahr', () => {
		expect( scrollEdges( 0, 400, 400 ) ).toEqual( {
			start: true,
			end: true,
		} );
	} );
} );
