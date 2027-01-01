import { describe, expect, it } from 'vitest';

import {
	dragSteps,
	nearestIndex,
	offsetTo,
	scrollEdges,
	snapDelta,
} from '../scroll-track';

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

describe( 'snapDelta', () => {
	const track = rect( 0, 400 );
	const items = [ rect( -130, 200 ), rect( 90, 200 ), rect( 310, 200 ) ];

	it( 'findet den nächsten Rastpunkt', () => {
		expect( snapDelta( track, items, { align: 'start' } ) ).toBe( 90 );
		expect( snapDelta( track, items, { align: 'center' } ) ).toBe( -10 );
		expect(
			snapDelta( track, items, { align: 'start', padding: 50 } )
		).toBe( 40 );
		expect( snapDelta( track, items, { align: 'start', rtl: true } ) ).toBe(
			-110
		);
	} );

	it( 'ohne Einrasten oder Elemente: 0', () => {
		expect( snapDelta( track, items, { align: 'none' } ) ).toBe( 0 );
		expect( snapDelta( track, [], { align: 'start' } ) ).toBe( 0 );
	} );
} );

it( 'dragSteps: ab 15 % eines Elements weiter', () => {
	expect( dragSteps( 0, 400 ) ).toBe( 0 );
	expect( dragSteps( 50, 400 ) ).toBe( 0 );
	expect( dragSteps( 80, 400 ) ).toBe( 1 );
	expect( dragSteps( -80, 400 ) ).toBe( -1 );
	expect( dragSteps( 410, 400 ) ).toBe( 1 );
	expect( dragSteps( 900, 400 ) ).toBe( 3 );
	expect( dragSteps( 80, 0 ) ).toBe( 0 );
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
