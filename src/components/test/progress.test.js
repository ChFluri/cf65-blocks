// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';

import { clampProgress, progressText } from '../progress';

describe( 'Fortschritt', () => {
	it( 'begrenzt auf ganze Zahlen 0–100', () => {
		expect( clampProgress( 42.6 ) ).toBe( 43 );
		expect( clampProgress( -3 ) ).toBe( 0 );
		expect( clampProgress( 250 ) ).toBe( 100 );
		expect( clampProgress( 'x' ) ).toBe( 0 );
		expect( clampProgress( undefined ) ).toBe( 0 );
	} );

	it( 'Text mit Prozentzeichen', () => {
		expect( progressText( 75 ) ).toBe( '75 %' );
	} );
} );
