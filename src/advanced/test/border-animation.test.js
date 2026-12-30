import { describe, expect, it } from 'vitest';

import fixtures from '../../../tests/fixtures/advanced/border-animation.json';
import {
	ATTRIBUTE,
	borderAnimationOutput,
	sanitizeBorderAnimation,
} from '../border-animation';

describe( 'Rahmen-Animation (gemeinsame Fälle mit PHP)', () => {
	it.each( fixtures.cases )( '$name', ( { input, sanitized, output } ) => {
		expect( sanitizeBorderAnimation( input[ ATTRIBUTE ] ) ).toEqual(
			sanitized
		);
		const result = borderAnimationOutput( input );
		expect(
			result ? { classes: result.classes, style: result.style } : null
		).toEqual( output );
	} );

	it( 'liefert die Variablen auch als Objekt (Editor)', () => {
		expect(
			borderAnimationOutput( {
				[ ATTRIBUTE ]: { type: 'light', color: '#fff', width: 4 },
			} ).vars
		).toEqual( { '--cf65-ba-c1': '#fff', '--cf65-ba-w': '4px' } );
	} );
} );
