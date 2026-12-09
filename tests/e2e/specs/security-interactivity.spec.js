/**
 * Phase 10A (Security-Review): gefälschte Interactivity-Kontexte.
 *
 * kses lässt `data-wp-interactive`, `data-wp-context` und `data-wp-on--*`
 * auch für Rollen ohne `unfiltered_html` durch. Wer Beiträge schreiben darf,
 * kann damit Bereiche bauen, die die Stores von cf65 nutzen. Adressen aus
 * dem Kontext dürfen deshalb nie ungeprüft geladen werden.
 */
const { readFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );

const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const fixture = ( block ) =>
	readFileSync(
		join( __dirname, '../../fixtures/blocks', block, 'v1.html' ),
		'utf8'
	);

const context = ( data ) => JSON.stringify( data ).replace( /'/g, '&#39;' );

const FAKE_MAP = `<!-- wp:html -->
<div class="cf65-map" data-wp-interactive="cf65/map" data-wp-context='${ context(
	{
		lat: 47,
		lng: 8,
		zoom: 3,
		text: '',
		script: 'data:text/javascript,window.cf65Pwned=1',
		style: 'data:text/css,body{}',
		loaded: false,
		loading: false,
		failed: false,
	}
) }'><button type="button" class="fake-map" data-wp-on--click="actions.load">Fake-Karte</button><div class="cf65-map__canvas" hidden></div></div>
<!-- /wp:html -->`;

const FAKE_VIDEO = `<!-- wp:html -->
<div class="cf65-video-popup" data-wp-interactive="cf65/video-popup" data-wp-context='${ context(
	{
		kind: 'iframe',
		src: 'javascript:top.cf65Pwned=2',
		title: 'x',
	}
) }'><a href="#nichts" class="fake-video" data-wp-on--click="actions.open">Fake-Video</a><dialog><div class="cf65-video-popup__frame"></div></dialog></div>
<!-- /wp:html -->`;

test.describe( 'Security: gefälschte Interactivity-Kontexte', () => {
	test( 'Karte und Video laden keine Adressen aus fremdem Markup', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await requestUtils.createPost( {
			title: 'Gefälschte Kontexte',
			status: 'publish',
			// Echte Blöcke laden die Stores, die gefälschten Bereiche nutzen sie.
			content: [
				fixture( 'map' ),
				fixture( 'video-popup' ),
				FAKE_MAP,
				FAKE_VIDEO,
			].join( '\n' ),
		} );
		const errors = [];
		page.on( 'pageerror', ( error ) => errors.push( error.message ) );

		await page.goto( `/?p=${ post.id }` );
		await page.waitForFunction( () =>
			document
				.querySelector( '.fake-map' )
				?.closest( '[data-wp-interactive]' )
		);

		await page.locator( '.fake-video' ).click();
		await expect(
			page.locator( '.fake-video ~ dialog iframe' )
		).toHaveCount( 0 );

		await page.locator( '.fake-map' ).click();
		// Leaflet kommt aus der Konfiguration des Servers, nicht aus dem Kontext.
		await expect
			.poll( () =>
				page.evaluate( () =>
					[ ...document.scripts ].map( ( { src } ) => src )
				)
			)
			.toContainEqual( expect.stringContaining( 'leaflet.js' ) );
		const scripts = await page.evaluate( () =>
			[ ...document.scripts ].map( ( { src } ) => src )
		);
		expect(
			scripts.filter( ( src ) => src.startsWith( 'data:' ) )
		).toEqual( [] );
		expect( await page.evaluate( () => window.cf65Pwned ) ).toBeUndefined();

		// Das echte Video funktioniert weiter.
		await page.locator( '.wp-block-cf65-video-popup a' ).first().click();
		await expect(
			page.locator( '.wp-block-cf65-video-popup dialog iframe' ).first()
		).toHaveAttribute(
			'src',
			/^https:\/\/www\.youtube-nocookie\.com\/embed\//
		);

		await requestUtils.rest( {
			path: `/wp/v2/posts/${ post.id }`,
			method: 'DELETE',
			params: { force: true },
		} );
	} );
} );
