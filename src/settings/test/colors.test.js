import { describe, expect, it } from 'vitest';

import { colorSlug } from '../colors';

describe( 'colorSlug', () => {
	it( 'macht aus Namen gültige Kurznamen', () => {
		expect( colorSlug( 'Primär 1!', [] ) ).toBe( 'primaer-1' );
		expect( colorSlug( '***', [] ) ).toBe( 'farbe' );
		expect( colorSlug( 'x'.repeat( 60 ), [] ) ).toHaveLength( 24 );
	} );

	it( 'ist eindeutig', () => {
		expect( colorSlug( 'Rot', [ 'rot', 'rot-2' ] ) ).toBe( 'rot-3' );
	} );
} );
