import { describe, expect, it } from 'vitest';

import { activeUnits, pad, remainingSeconds, split, UNITS } from '../time';

const ALL = Object.keys( UNITS );

describe( 'Countdown: Zeit', () => {
	it( 'zerlegt die Restzeit in alle Einheiten', () => {
		expect( split( 2 * 86400 + 3 * 3600 + 4 * 60 + 5, ALL ) ).toEqual( {
			days: 2,
			hours: 3,
			minutes: 4,
			seconds: 5,
		} );
	} );

	it( 'die grösste Einheit nimmt fehlende grössere auf', () => {
		expect(
			split( 2 * 86400 + 3 * 3600 + 61, [ 'hours', 'minutes' ] )
		).toEqual( {
			hours: 51,
			minutes: 1,
		} );
	} );

	it( 'negative und ungültige Werte gelten als 0', () => {
		expect( split( -5, [ 'seconds' ] ) ).toEqual( { seconds: 0 } );
		expect( split( 'x', [ 'days' ] ) ).toEqual( { days: 0 } );
	} );

	it( 'Einheiten aus den Attributen, sonst alle', () => {
		expect(
			activeUnits( { showDays: false, showSeconds: false } )
		).toEqual( [ 'hours', 'minutes' ] );
		expect(
			activeUnits( {
				showDays: false,
				showHours: false,
				showMinutes: false,
				showSeconds: false,
			} )
		).toEqual( ALL );
		expect( activeUnits( {} ) ).toEqual( ALL );
	} );

	it( 'führende Null ausser bei Tagen', () => {
		expect( pad( 'days', 5 ) ).toBe( '5' );
		expect( pad( 'hours', 5 ) ).toBe( '05' );
		expect( pad( 'seconds', 42 ) ).toBe( '42' );
	} );

	it( 'Restzeit in ganzen Sekunden, aufgerundet', () => {
		expect( remainingSeconds( 10_000, 8_500 ) ).toBe( 2 );
		expect( remainingSeconds( 10_000, 10_000 ) ).toBe( 0 );
		expect( remainingSeconds( 10_000, 12_000 ) ).toBe( 0 );
	} );
} );
