import { describe, expect, it } from 'vitest';

import {
	formatCoordinate,
	osmUrl,
	parseCoordinates,
	validLat,
	validLng,
	validZoom,
} from '../coordinates';

describe( 'Koordinaten', () => {
	it( 'prüft Bereiche', () => {
		expect( validLat( 47.5 ) ).toBe( 47.5 );
		expect( validLat( 91 ) ).toBeNull();
		expect( validLat( '47' ) ).toBeNull();
		expect( validLat( NaN ) ).toBeNull();
		expect( validLng( -180 ) ).toBe( -180 );
		expect( validLng( 180.1 ) ).toBeNull();
		expect( validZoom( 3 ) ).toBe( 3 );
		expect( validZoom( 20 ) ).toBe( 15 );
		expect( validZoom( 2.5 ) ).toBe( 15 );
	} );

	it( 'rundet auf 6 Stellen ohne Nullen', () => {
		expect( formatCoordinate( 47.37690000001 ) ).toBe( '47.3769' );
		expect( formatCoordinate( 8.123456789 ) ).toBe( '8.123457' );
		expect( formatCoordinate( -0.5 ) ).toBe( '-0.5' );
	} );

	it( 'baut den Link auf openstreetmap.org', () => {
		expect( osmUrl( { lat: 47.3769, lng: 8.5417, zoom: 16 } ) ).toBe(
			'https://www.openstreetmap.org/?mlat=47.3769&mlon=8.5417#map=16/47.3769/8.5417'
		);
		expect( osmUrl( { lat: 47.3769 } ) ).toBeNull();
	} );

	it( 'liest eingefügte Koordinaten', () => {
		expect( parseCoordinates( '47.3769, 8.5417' ) ).toEqual( {
			lat: 47.3769,
			lng: 8.5417,
		} );
		expect( parseCoordinates( ' -33.86 151.21 ' ) ).toEqual( {
			lat: -33.86,
			lng: 151.21,
		} );
		expect( parseCoordinates( '95, 8' ) ).toBeNull();
		expect( parseCoordinates( 'Bahnhofstrasse 1' ) ).toBeNull();
	} );
} );
