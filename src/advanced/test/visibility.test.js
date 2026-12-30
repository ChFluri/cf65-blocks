import { describe, expect, it } from 'vitest';

import { sanitizeHide } from '../visibility';

describe( 'Sichtbarkeit (wie VisibilityTest in PHP)', () => {
	it.each( [
		[ undefined, null ],
		[ 'mobile', null ],
		[ [], null ],
		[ [ 'watch', 1 ], null ],
		[
			[ 'mobile', 'desktop', 'mobile' ],
			[ 'desktop', 'mobile' ],
		],
	] )( '%j → %j', ( input, expected ) => {
		expect( sanitizeHide( input ) ).toEqual( expected );
	} );
} );
