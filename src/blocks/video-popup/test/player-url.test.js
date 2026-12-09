import { describe, expect, it } from 'vitest';

import urls from '../../../../tests/fixtures/video/urls.json';
import { playerUrl } from '../player-url';

const BASE = 'https://example.test/seite/';

describe( 'playerUrl', () => {
	it( 'lässt alle Player-Adressen des Servers durch', () => {
		const embeds = urls
			.map( ( { embed } ) => embed )
			.filter( ( embed ) => typeof embed === 'string' );
		expect( embeds.length ).toBeGreaterThan( 3 );
		for ( const embed of embeds ) {
			expect( playerUrl( 'iframe', embed, BASE ) ).toBe( embed );
		}
	} );

	it( 'Videos aus der Mediathek: nur http(s)', () => {
		expect(
			playerUrl( 'video', '/wp-content/uploads/film.mp4', BASE )
		).toBe( 'https://example.test/wp-content/uploads/film.mp4' );
		expect( playerUrl( 'video', 'https://cdn.test/film.mp4', BASE ) ).toBe(
			'https://cdn.test/film.mp4'
		);
		expect( playerUrl( 'video', 'data:video/mp4;base64,AAAA', BASE ) ).toBe(
			null
		);
	} );

	it.each( [
		[ 'iframe', 'javascript:alert(1)' ],
		[ 'iframe', 'JaVaScRiPt:alert(1)' ],
		[ 'iframe', 'data:text/html,<script>alert(1)</script>' ],
		[ 'iframe', 'https://evil.test/embed/x' ],
		[ 'iframe', 'http://www.youtube-nocookie.com/embed/x' ],
		[ 'iframe', 'https://www.youtube-nocookie.com/watch?v=x' ],
		[ 'iframe', 'https://www.youtube-nocookie.com:8443/embed/x' ],
		[ 'iframe', 'https://user:pw@player.vimeo.com/video/1' ],
		[ 'iframe', 'https://player.vimeo.com.evil.test/video/1' ],
		[ 'iframe', '//evil.test/embed/' ],
		[ 'video', 'javascript:alert(1)' ],
		[ 'script', 'https://player.vimeo.com/video/1' ],
		[ 'iframe', 42 ],
		[ 'iframe', '' ],
	] )( 'lehnt ab: %s %s', ( kind, src ) => {
		expect( playerUrl( kind, src, BASE ) ).toBeNull();
	} );
} );
