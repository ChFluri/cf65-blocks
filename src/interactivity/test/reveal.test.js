// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';

vi.mock( '@wordpress/interactivity', () => ( {
	getContext: vi.fn(),
	getElement: vi.fn(),
	store: vi.fn(),
} ) );

const { counter } = await import( '../reveal' );

describe( 'Reveal: Zähler', () => {
	it( 'zeigt Werte im Format der ersten Zahl, Markup bleibt', () => {
		const element = document.createElement( 'p' );
		element.innerHTML = "CHF <strong>1'200</strong>+";
		counter( element ).show( 950.4 );
		expect( element.innerHTML ).toBe( 'CHF <strong>950</strong>+' );
	} );

	it( 'ohne Zahl kein Zähler', () => {
		const element = document.createElement( 'p' );
		element.textContent = 'keine';
		expect( counter( element ) ).toBeNull();
	} );

	it( 'läuft vom Startwert bis zum Endwert', () => {
		const element = document.createElement( 'span' );
		element.textContent = '75 %';
		const frames = [];
		vi.spyOn( window, 'requestAnimationFrame' ).mockImplementation(
			( callback ) => frames.push( callback )
		);
		vi.spyOn( window.performance, 'now' ).mockReturnValue( 0 );
		counter( element ).run( 10, 1000 );
		frames.shift()( 500 );
		const middle = Number.parseInt( element.textContent, 10 );
		expect( middle ).toBeGreaterThan( 42 );
		expect( middle ).toBeLessThan( 75 );
		frames.shift()( 1000 );
		expect( element.textContent ).toBe( '75 %' );
		expect( frames ).toHaveLength( 0 );
	} );
} );
