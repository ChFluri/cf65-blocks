// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import cases from '../../../tests/fixtures/advanced/background-video.json';
import { sanitizeBackgroundVideo } from '../background-video';
import { controlVideo } from '../play-video';

describe( 'sanitizeBackgroundVideo', () => {
	it.each( cases )( '%j', ( input, expected ) => {
		expect( sanitizeBackgroundVideo( input ) ).toEqual( expected );
	} );
} );

describe( 'controlVideo', () => {
	// Fenster mit steuerbarer Sichtbarkeit.
	const setup = ( { reduced = false, saveData = false, play } = {} ) => {
		let notify;
		const win = {
			matchMedia: () => ( { matches: reduced } ),
			navigator: { connection: { saveData } },
			IntersectionObserver: class {
				constructor( callback ) {
					notify = ( isIntersecting ) =>
						callback( [ { isIntersecting } ] );
				}
				observe() {}
			},
		};
		document.body.innerHTML =
			'<video></video><button hidden data-pause="Anhalten" data-play="Abspielen"></button>';
		const [ video, button ] = document.body.children;
		video.play = play ?? vi.fn( () => Promise.resolve() );
		video.pause = vi.fn();
		controlVideo( video, button, win );
		return { video, button, notify: ( on ) => notify( on ) };
	};

	afterEach( () => {
		document.body.innerHTML = '';
	} );

	it( 'läuft, solange es sichtbar ist', () => {
		const { video, button, notify } = setup();
		expect( video.play ).not.toHaveBeenCalled();
		expect( button.hidden ).toBe( false );
		expect( button.getAttribute( 'aria-label' ) ).toBe( 'Anhalten' );
		notify( true );
		expect( video.play ).toHaveBeenCalledTimes( 1 );
		notify( false );
		expect( video.pause ).toHaveBeenCalledTimes( 1 );
	} );

	it( 'bleibt nach dem Anhalten stehen', () => {
		const { video, button, notify } = setup();
		notify( true );
		button.click();
		expect( button.classList.contains( 'is-paused' ) ).toBe( true );
		expect( button.getAttribute( 'aria-label' ) ).toBe( 'Abspielen' );
		notify( false );
		notify( true );
		expect( video.play ).toHaveBeenCalledTimes( 1 );
		button.click();
		expect( video.play ).toHaveBeenCalledTimes( 2 );
	} );

	it.each( [ { reduced: true }, { saveData: true } ] )(
		'startet nicht von selbst: %j',
		( options ) => {
			const { video, button, notify } = setup( options );
			notify( true );
			expect( video.play ).not.toHaveBeenCalled();
			button.click();
			expect( video.play ).toHaveBeenCalledTimes( 1 );
		}
	);

	it( 'zeigt den Startknopf, wenn der Browser das Abspielen verweigert', async () => {
		const { button, notify } = setup( {
			play: () =>
				Promise.reject(
					Object.assign( new Error(), { name: 'NotAllowedError' } )
				),
		} );
		notify( true );
		await vi.waitFor( () =>
			expect( button.getAttribute( 'aria-label' ) ).toBe( 'Abspielen' )
		);
	} );
} );
