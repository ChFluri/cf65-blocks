/**
 * Blöcke Welle 2, Gruppe 5C: Carousel, Horizontal Scroller, Video Popup.
 *
 * Beiträge entstehen per REST aus den Fixtures (gespeichertes Markup) –
 * so prüft der Test genau das, was in der Datenbank steht.
 */
const { readFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );

const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const BASE_URL = process.env.WP_BASE_URL ?? 'http://localhost:8889';
const EXTERNAL = /youtube|youtu\.be|vimeo/;

const fixture = ( block ) =>
	readFileSync(
		join( __dirname, '../../fixtures/blocks', block, 'v1.html' ),
		'utf8'
	);

/**
 * Seite als Besucher öffnen. Anfragen an YouTube/Vimeo werden abgefangen
 * und mitgeschrieben.
 *
 * @param {import('@playwright/test').Page} page         Editor-Seite.
 * @param {number}                          postId       Beitrag.
 * @param {Object}                          [options]    Kontext-Optionen.
 * @param {boolean}                         [options.js] JavaScript an.
 * @return {Promise<Object>} { front, external, close }.
 */
async function visit( page, postId, { js = true } = {} ) {
	const visitor = await page
		.context()
		.browser()
		.newContext( {
			baseURL: BASE_URL,
			viewport: { width: 1280, height: 900 },
			javaScriptEnabled: js,
			storageState: { cookies: [], origins: [] },
		} );
	const external = [];
	await visitor.route( EXTERNAL, ( route ) => {
		external.push( route.request().url() );
		return route.abort();
	} );
	const front = await visitor.newPage();
	await front.goto( `/?p=${ postId }` );
	return { front, external, close: () => visitor.close() };
}

const scrollLeft = ( locator ) =>
	locator.evaluate( ( element ) => Math.abs( element.scrollLeft ) );

test.describe( 'Blöcke Gruppe 5C (interaktiv)', () => {
	test( 'Carousel: Rollen, Pfeile, Punkte und Scrollen', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await requestUtils.createPost( {
			title: 'Carousel',
			content: fixture( 'carousel' ),
			status: 'publish',
		} );
		const { front, close } = await visit( page, post.id );

		const carousel = front.getByRole( 'region', { name: 'Kundenstimmen' } );
		await expect( carousel ).toHaveAttribute(
			'aria-roledescription',
			'Carousel'
		);
		const slides = carousel.locator( '.cf65-carousel-slide' );
		await expect( slides ).toHaveCount( 3 );
		await expect( slides.nth( 1 ) ).toHaveAttribute( 'role', 'group' );
		await expect( slides.nth( 1 ) ).toHaveAttribute(
			'aria-label',
			'2 von 3'
		);

		const track = carousel.locator( '.cf65-carousel__track' );
		const prev = carousel.getByRole( 'button', {
			name: 'Vorherige Folie',
		} );
		const next = carousel.getByRole( 'button', { name: 'Nächste Folie' } );
		const dots = carousel.locator( '.cf65-carousel__dot' );
		await expect( dots ).toHaveCount( 3 );
		await expect( prev ).toHaveAttribute( 'aria-disabled', 'true' );
		await expect( dots.nth( 0 ) ).toHaveAttribute( 'aria-current', 'true' );

		await next.click();
		await expect( dots.nth( 1 ) ).toHaveAttribute( 'aria-current', 'true' );
		await expect( dots.nth( 0 ) ).toHaveAttribute(
			'aria-current',
			'false'
		);
		await expect( prev ).toHaveAttribute( 'aria-disabled', 'false' );
		await expect.poll( () => scrollLeft( track ) ).toBeGreaterThan( 100 );
		await expect( slides.nth( 1 ) ).toBeInViewport( { ratio: 0.9 } );

		await dots.nth( 2 ).click();
		await expect( next ).toHaveAttribute( 'aria-disabled', 'true' );
		await expect( slides.nth( 2 ) ).toBeInViewport( { ratio: 0.9 } );
		// Am Ende bleibt „Nächste“ wirkungslos (aria-disabled: Klick erzwingen).
		await next.click( { force: true } );
		await expect( dots.nth( 2 ) ).toHaveAttribute( 'aria-current', 'true' );

		// Wischen/Scrollen: der Punkt folgt der sichtbaren Folie.
		await track.evaluate( ( element ) => element.scrollTo( { left: 0 } ) );
		await expect( dots.nth( 0 ) ).toHaveAttribute( 'aria-current', 'true' );
		await expect( prev ).toHaveAttribute( 'aria-disabled', 'true' );

		// Tastatur: Spur fokussierbar.
		await expect( track ).toHaveAttribute( 'tabindex', '0' );
		await close();
	} );

	test( 'Carousel ohne JavaScript: scrollbare Liste ohne Bedienelemente', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await requestUtils.createPost( {
			title: 'Carousel ohne JS',
			content: fixture( 'carousel' ),
			status: 'publish',
		} );
		const { front, close } = await visit( page, post.id, { js: false } );

		const carousel = front.locator( '.cf65-carousel' );
		await expect(
			carousel.locator( '.cf65-carousel__controls' )
		).toBeHidden();
		const track = carousel.locator( '.cf65-carousel__track' );
		const overflow = await track.evaluate(
			( element ) => element.scrollWidth > element.clientWidth
		);
		expect( overflow ).toBe( true );
		await close();
	} );

	test( 'Carousel ohne Pfeile: nur Punkte', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await requestUtils.createPost( {
			title: 'Carousel Punkte',
			content: fixture( 'carousel-slide' ),
			status: 'publish',
		} );
		const { front, close } = await visit( page, post.id );

		const carousel = front.getByRole( 'region', { name: 'Carousel' } );
		await expect( carousel.locator( '.cf65-carousel__arrow' ) ).toHaveCount(
			0
		);
		await expect( carousel.locator( '.cf65-carousel__dot' ) ).toHaveCount(
			2
		);
		await close();
	} );

	test( 'Horizontal Scroller: Bezeichnung, Pfeile, Ränder', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await requestUtils.createPost( {
			title: 'Scroller',
			content: fixture( 'horizontal-scroller' ),
			status: 'publish',
		} );
		const { front, close } = await visit( page, post.id );

		const track = front.getByRole( 'region', { name: 'Neuheiten' } );
		await expect( track ).toHaveAttribute( 'tabindex', '0' );
		const scroller = front.locator( '.cf65-scroller' ).first();
		const prev = scroller.getByRole( 'button', {
			name: 'Zurück scrollen',
		} );
		const next = scroller.getByRole( 'button', {
			name: 'Weiter scrollen',
		} );
		await expect( prev ).toHaveAttribute( 'aria-disabled', 'true' );
		await expect( next ).toHaveAttribute( 'aria-disabled', 'false' );

		await next.click();
		await expect.poll( () => scrollLeft( track ) ).toBeGreaterThan( 100 );
		await expect( prev ).toHaveAttribute( 'aria-disabled', 'false' );

		await track.evaluate( ( element ) =>
			element.scrollTo( { left: element.scrollWidth } )
		);
		await expect( next ).toHaveAttribute( 'aria-disabled', 'true' );

		// Zweiter Scroller: ohne eigene Bezeichnung und ohne Pfeile.
		const plain = front.getByRole( 'group', {
			name: 'Scrollbarer Bereich',
		} );
		await expect( plain ).toHaveAttribute( 'tabindex', '0' );
		await expect(
			front.locator( '.cf65-scroller' ).nth( 1 ).locator( 'button' )
		).toHaveCount( 0 );
		await close();
	} );

	test( 'Horizontal Scroller: Pfeile verschwinden, wenn alles passt', async ( {
		page,
		requestUtils,
	} ) => {
		const content = fixture( 'horizontal-scroller' ).replace(
			'"itemWidth":{"desktop":"300px","mobile":"80%"}',
			'"itemWidth":{"desktop":"50px","mobile":"50px"}'
		);
		const post = await requestUtils.createPost( {
			title: 'Scroller passt',
			content,
			status: 'publish',
		} );
		const { front, close } = await visit( page, post.id );

		const scroller = front.locator( '.cf65-scroller' ).first();
		await expect( scroller ).toHaveClass( /\bis-static\b/ );
		await expect(
			scroller.locator( '.cf65-scroller__arrows' )
		).toBeHidden();
		await close();
	} );

	test( 'Video Popup: lädt erst beim Klick, schliesst und räumt auf', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await requestUtils.createPost( {
			title: 'Video',
			content: fixture( 'video-popup' ),
			status: 'publish',
		} );
		const { front, external, close } = await visit( page, post.id );

		const youtube = front.getByRole( 'link', { name: 'Video: Rundgang' } );
		await expect( youtube ).toHaveAttribute( 'aria-haspopup', 'dialog' );
		await expect( front.locator( 'iframe' ) ).toHaveCount( 0 );
		await front.waitForLoadState( 'networkidle' );
		expect( external ).toEqual( [] );

		await youtube.click();
		const dialog = front.getByRole( 'dialog', { name: 'Video: Rundgang' } );
		await expect( dialog ).toBeVisible();
		await expect( dialog.locator( 'iframe' ) ).toHaveAttribute(
			'src',
			'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0'
		);
		await expect( dialog.locator( 'iframe' ) ).toHaveAttribute(
			'title',
			'Video: Rundgang'
		);
		expect( front.url() ).not.toContain( 'youtube' );

		await front.keyboard.press( 'Escape' );
		await expect( dialog ).toBeHidden();
		await expect( front.locator( 'iframe' ) ).toHaveCount( 0 );
		await expect( youtube ).toBeFocused();

		// Vimeo, mit dem Schliessen-Button.
		await front
			.getByRole( 'link', { name: 'Video abspielen' } )
			.first()
			.click();
		const vimeo = front.getByRole( 'dialog', { name: 'Video abspielen' } );
		await expect( vimeo.locator( 'iframe' ) ).toHaveAttribute(
			'src',
			'https://player.vimeo.com/video/76979871?autoplay=1&dnt=1'
		);
		await vimeo.getByRole( 'button', { name: 'Schliessen' } ).click();
		await expect( vimeo ).toBeHidden();
		await expect( front.locator( 'iframe' ) ).toHaveCount( 0 );

		// Unbekannte Adresse: gewöhnlicher Link ohne Popup.
		const plain = front.locator( '.cf65-v1d3o003' );
		await expect( plain.locator( 'dialog' ) ).toHaveCount( 0 );
		await expect( plain.locator( 'a' ) ).toHaveAttribute(
			'href',
			'https://example.org/film'
		);
		await expect( plain.locator( 'a' ) ).not.toHaveAttribute(
			'aria-haspopup'
		);
		await close();
	} );

	test( 'Video Popup ohne JavaScript: Link zum Anbieter', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await requestUtils.createPost( {
			title: 'Video ohne JS',
			content: fixture( 'video-popup' ),
			status: 'publish',
		} );
		const { front, external, close } = await visit( page, post.id, {
			js: false,
		} );

		await expect(
			front.getByRole( 'link', { name: 'Video: Rundgang' } )
		).toHaveAttribute(
			'href',
			'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
		);
		expect( external ).toEqual( [] );
		await close();
	} );
} );
