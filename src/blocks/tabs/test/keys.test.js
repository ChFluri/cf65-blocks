import { describe, expect, it } from 'vitest';

import { nextIndex } from '../keys';

describe( 'nextIndex (Tastatur der Reiterleiste)', () => {
	it.each( [
		[ 'ArrowRight', 0, 1 ],
		[ 'ArrowRight', 2, 0 ],
		[ 'ArrowLeft', 0, 2 ],
		[ 'ArrowLeft', 2, 1 ],
		[ 'Home', 2, 0 ],
		[ 'End', 0, 2 ],
	] )( 'horizontal: %s von %i → %i', ( key, index, expected ) => {
		expect( nextIndex( key, index, 3 ) ).toBe( expected );
	} );

	it( 'horizontal: ↑/↓ und andere Tasten sind nicht zuständig', () => {
		expect( nextIndex( 'ArrowDown', 0, 3 ) ).toBeNull();
		expect( nextIndex( 'ArrowUp', 0, 3 ) ).toBeNull();
		expect( nextIndex( 'Enter', 0, 3 ) ).toBeNull();
	} );

	it( 'vertikal: ↑/↓ und ←/→', () => {
		expect( nextIndex( 'ArrowDown', 0, 3, true ) ).toBe( 1 );
		expect( nextIndex( 'ArrowUp', 0, 3, true ) ).toBe( 2 );
		expect( nextIndex( 'ArrowRight', 1, 3, true ) ).toBe( 2 );
		expect( nextIndex( 'ArrowLeft', 1, 3, true ) ).toBe( 0 );
	} );

	it( 'ungültiger Ausgangspunkt', () => {
		expect( nextIndex( 'ArrowRight', -1, 3 ) ).toBeNull();
		expect( nextIndex( 'ArrowRight', 3, 3 ) ).toBeNull();
		expect( nextIndex( 'Home', 0, 0 ) ).toBeNull();
	} );
} );
