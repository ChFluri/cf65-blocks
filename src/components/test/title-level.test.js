// @vitest-environment jsdom

import { describe, expect, it } from 'vitest';

import { safeTitleLevel } from '../title-level';

describe( 'safeTitleLevel', () => {
	it.each( [ 2, 3, 4, 5, 6 ] )( 'Ebene %i bleibt', ( level ) => {
		expect( safeTitleLevel( level ) ).toBe( level );
	} );

	it.each( [ 1, 7, 0, '3', null, undefined, 3.5 ] )(
		'%s → Standard 3',
		( level ) => {
			expect( safeTitleLevel( level ) ).toBe( 3 );
		}
	);
} );
