import { describe, expect, it } from 'vitest';

import cases from '../../../../tests/fixtures/image/frame.json';
import metadata from '../block.json';
import { needsFrame } from '../frame';

describe( 'Rahmen um das Bild', () => {
	it.each( cases )( '$name', ( { attributes, expected } ) => {
		expect( needsFrame( attributes ) ).toBe( expected );
	} );

	it( 'Die Liste nennt nur vorhandene Attribute', () => {
		expect( Object.keys( metadata.attributes ) ).toEqual(
			expect.arrayContaining( metadata.supports.cf65.frame )
		);
	} );
} );
