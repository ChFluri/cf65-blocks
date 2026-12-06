// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';

import {
	ENTRANCE_DONE,
	SCROLL_JS,
	startEntrance,
	startScrollFallback,
	viewProgress,
} from '../frontend';
import { previewOutput } from '../motion';

/**
 * Fenster mit steuerbarem IntersectionObserver.
 *
 * @param {Object} extra Weitere Eigenschaften.
 * @return {{win: Object, observers: Array}} Fenster und erzeugte Observer.
 */
function fakeWindow( extra = {} ) {
	const observers = [];
	class FakeObserver {
		constructor( callback, options ) {
			this.callback = callback;
			this.options = options;
			this.targets = new Set();
			observers.push( this );
		}
		observe( target ) {
			this.targets.add( target );
		}
		unobserve( target ) {
			this.targets.delete( target );
		}
		disconnect() {
			this.targets.clear();
		}
		fire( target, isIntersecting ) {
			this.callback( [ { target, isIntersecting } ] );
		}
	}
	const win = {
		IntersectionObserver: FakeObserver,
		innerHeight: 800,
		requestAnimationFrame: ( callback ) => {
			callback();
			return 0;
		},
		cancelAnimationFrame: vi.fn(),
		addEventListener: vi.fn(),
		removeEventListener: vi.fn(),
		...extra,
	};
	return { win, observers };
}

describe( 'viewProgress (wie view() mit cover)', () => {
	it( 'rechnet den Weg durch das Fenster', () => {
		expect( viewProgress( { top: 800, height: 200 }, 800 ) ).toBe( 0 );
		expect( viewProgress( { top: 300, height: 200 }, 800 ) ).toBe( 0.5 );
		expect( viewProgress( { top: -200, height: 200 }, 800 ) ).toBe( 1 );
		expect( viewProgress( { top: 2000, height: 200 }, 800 ) ).toBe( 0 );
		expect( viewProgress( { top: -900, height: 200 }, 800 ) ).toBe( 1 );
		expect( viewProgress( { top: 0, height: 0 }, 0 ) ).toBe( 0 );
	} );
} );

describe( 'Einblenden', () => {
	it( 'markiert beim Sichtbarwerden einmalig', () => {
		const { win, observers } = fakeWindow();
		const element = document.createElement( 'div' );
		startEntrance( [ element ], win );

		observers[ 0 ].fire( element, false );
		expect( element.classList.contains( ENTRANCE_DONE ) ).toBe( false );
		observers[ 0 ].fire( element, true );
		expect( element.classList.contains( ENTRANCE_DONE ) ).toBe( true );
		expect( observers[ 0 ].targets.size ).toBe( 0 );
	} );

	it( 'ohne IntersectionObserver sofort sichtbar', () => {
		const element = document.createElement( 'div' );
		startEntrance( [ element ], { document } );
		expect( element.classList.contains( ENTRANCE_DONE ) ).toBe( true );
	} );
} );

describe( 'Scrollen ohne Scroll-Timeline', () => {
	it( 'setzt Klasse und Fortschritt', () => {
		const { win, observers } = fakeWindow();
		const element = document.createElement( 'div' );
		element.getBoundingClientRect = () => ( { top: 300, height: 200 } );
		const stop = startScrollFallback( [ element ], win );

		expect( element.classList.contains( SCROLL_JS ) ).toBe( true );
		expect( element.style.getPropertyValue( '--cf65-p' ) ).toBe( '0.5' );

		element.getBoundingClientRect = () => ( { top: -500, height: 200 } );
		observers[ 0 ].fire( element, true );
		expect( element.style.getPropertyValue( '--cf65-p' ) ).toBe( '0.9999' );
		expect( win.addEventListener ).toHaveBeenCalledWith(
			'scroll',
			expect.any( Function ),
			{ passive: true }
		);
		stop();
		expect( win.removeEventListener ).toHaveBeenCalled();
	} );

	it( 'nichts zu tun, wenn der Browser view() kann', () => {
		const { win } = fakeWindow( {
			CSS: { supports: () => true },
		} );
		const element = document.createElement( 'div' );
		startScrollFallback( [ element ], win );
		expect( element.classList.contains( SCROLL_JS ) ).toBe( false );
	} );
} );

describe( 'Editor-Vorschau', () => {
	it( 'spielt ohne Geräte-Abschaltung', () => {
		expect(
			previewOutput( {
				type: 'entrance',
				preset: 'fade',
				off: [ 'desktop' ],
			} )
		).toEqual( {
			classes: [ 'cf65-motion-in', 'is-cf65-in' ],
			vars: { '--cf65-m-opacity': '0' },
		} );
		expect(
			previewOutput( { type: 'scroll', scrollRotate: 10 } ).classes
		).toEqual( [ 'cf65-motion-scroll', 'cf65-motion-preview' ] );
		expect( previewOutput( { type: 'scroll' } ) ).toBeNull();
	} );
} );
