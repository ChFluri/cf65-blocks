/**
 * Blöcke Welle 2, Gruppe 5D: Inhaltsverzeichnis, Karte.
 *
 * Beiträge entstehen per REST aus gespeichertem Markup – so prüft der Test
 * genau das, was in der Datenbank steht.
 */
const { readFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );

const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const BASE_URL = process.env.WP_BASE_URL ?? 'http://localhost:8889';
const OSM = /openstreetmap\.org/;

const fixture = ( block ) =>
	readFileSync(
		join( __dirname, '../../fixtures/blocks', block, 'v1.html' ),
		'utf8'
	);

const heading = ( id, level, content, anchor ) => {
	const attrs = { uniqueId: id, content };
	if ( level !== 2 ) {
		attrs.level = level;
	}
	if ( anchor ) {
		attrs.anchor = anchor;
	}
	const idAttr = anchor ? ` id="${ anchor }"` : '';
	return `<!-- wp:cf65/heading ${ JSON.stringify(
		attrs
	) } -->\n<h${ level }${ idAttr } class="wp-block-cf65-heading cf65-block cf65-heading cf65-${ id }">${ content }</h${ level }>\n<!-- /wp:cf65/heading -->`;
};

const toc = ( id, attrs = {} ) =>
	`<!-- wp:cf65/table-of-contents ${ JSON.stringify( {
		uniqueId: id,
		...attrs,
	} ) } /-->`;

/**
 * Seite als Besucher öffnen; Anfragen an OpenStreetMap werden abgefangen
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
	await visitor.route( OSM, ( route ) => {
		external.push( route.request().url() );
		return route.abort();
	} );
	const front = await visitor.newPage();
	await front.goto( `/?p=${ postId }` );
	return { front, external, close: () => visitor.close() };
}

test.describe( 'Blöcke Gruppe 5D', () => {
	test( 'Inhaltsverzeichnis: Liste aus den angezeigten Überschriften', async ( {
		page,
		requestUtils,
	} ) => {
		const content = [
			toc( 't0c00001' ),
			heading( 'h3ad0001', 2, 'Einleitung' ),
			heading( 'h3ad0002', 3, 'Erste &amp; zweite Sache' ),
			heading( 'h3ad0003', 4, 'Ganz tief' ),
			heading( 'h3ad0004', 2, 'Eigener Anker', 'mein-anker' ),
			heading( 'h3ad0005', 2, 'Einleitung' ),
			toc( 't0c00002', { title: 'Nur H4', minLevel: 4, maxLevel: 4 } ),
			toc( 't0c00003', { minLevel: 5, maxLevel: 6 } ),
		].join( '\n\n' );
		const post = await requestUtils.createPost( {
			title: 'Inhaltsverzeichnis',
			content,
			status: 'publish',
		} );
		const { front, close } = await visit( page, post.id );

		const main = front.getByRole( 'navigation', { name: 'Inhalt' } );
		await expect( main ).toBeVisible();
		await expect( main.locator( '.cf65-toc__title' ) ).toHaveText(
			'Inhalt'
		);
		const links = main.getByRole( 'link' );
		await expect( links ).toHaveText( [
			'Einleitung',
			'Erste & zweite Sache',
			'Eigener Anker',
			'Einleitung',
		] );
		await expect( links.nth( 0 ) ).toHaveAttribute( 'href', '#einleitung' );
		await expect( links.nth( 2 ) ).toHaveAttribute( 'href', '#mein-anker' );
		await expect( links.nth( 3 ) ).toHaveAttribute(
			'href',
			'#einleitung-2'
		);
		// H3 steckt in der Liste des vorangehenden H2.
		await expect(
			main.locator( '.cf65-toc__list .cf65-toc__list a' )
		).toHaveText( 'Erste & zweite Sache' );

		// IDs an den Überschriften, eigener Anker bleibt.
		await expect(
			front.getByRole( 'heading', { name: 'Ganz tief' } )
		).toHaveAttribute( 'id', 'ganz-tief' );
		await expect(
			front.getByRole( 'heading', { name: 'Eigener Anker' } )
		).toHaveAttribute( 'id', 'mein-anker' );

		await links.nth( 2 ).click();
		await expect( front ).toHaveURL( /#mein-anker$/ );
		await expect(
			front.getByRole( 'heading', { name: 'Eigener Anker' } )
		).toBeInViewport();

		// Eigene Ebenen; ohne passende Überschriften bleibt der Block verborgen.
		const deep = front.getByRole( 'navigation', { name: 'Nur H4' } );
		await expect( deep.getByRole( 'link' ) ).toHaveText( [ 'Ganz tief' ] );
		await expect( front.locator( '.cf65-t0c00003' ) ).toBeHidden();
		await close();
	} );

	test( 'Karte: lädt erst auf Klick', async ( { page, requestUtils } ) => {
		const post = await requestUtils.createPost( {
			title: 'Karte',
			content: fixture( 'map' ),
			status: 'publish',
		} );
		const { front, external, close } = await visit( page, post.id );

		const map = front.locator( '.cf65-m4p00001' );
		await expect( map.locator( '.cf65-map__address' ) ).toHaveText(
			'Bahnhofplatz 1\n8001 Zürich'
		);
		const link = map.getByRole( 'link', {
			name: 'Auf OpenStreetMap öffnen',
		} );
		await expect( link ).toHaveAttribute(
			'href',
			'https://www.openstreetmap.org/?mlat=47.378177&mlon=8.540192#map=16/47.378177/8.540192'
		);
		await front.waitForLoadState( 'networkidle' );
		expect( external ).toEqual( [] );
		expect(
			await front.evaluate( () => typeof window.L === 'undefined' )
		).toBe( true );

		await map.getByRole( 'button', { name: 'Karte laden' } ).click();
		const canvas = map.getByRole( 'region', {
			name: 'Karte: Bahnhofplatz 1 8001 Zürich',
		} );
		await expect( canvas ).toBeVisible();
		await expect( canvas ).toBeFocused();
		await expect( canvas ).toHaveClass( /leaflet-container/ );
		await expect( canvas.locator( '.leaflet-marker-icon' ) ).toHaveCount(
			1
		);
		await expect( map.locator( '.cf65-map__placeholder' ) ).toBeHidden();
		const box = await canvas.boundingBox();
		expect( Math.round( box.height ) ).toBe( 360 );
		await expect
			.poll( () =>
				external.some( ( url ) =>
					url.startsWith( 'https://tile.openstreetmap.org/16/' )
				)
			)
			.toBe( true );

		// Markierung zeigt die Adresse.
		await canvas.locator( '.leaflet-marker-icon' ).click();
		await expect( canvas.locator( '.leaflet-popup-content' ) ).toHaveText(
			'Bahnhofplatz 1\n8001 Zürich'
		);

		// Zweite Karte unberührt.
		await expect(
			front.locator( '.cf65-m4p00002 .cf65-map__canvas' )
		).toBeHidden();
		await close();
	} );

	test( 'Karte ohne JavaScript: Link statt Knopf', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await requestUtils.createPost( {
			title: 'Karte ohne JS',
			content: fixture( 'map' ),
			status: 'publish',
		} );
		const { front, external, close } = await visit( page, post.id, {
			js: false,
		} );

		const map = front.locator( '.cf65-m4p00002' );
		await expect(
			map.getByRole( 'link', { name: 'Grössere Karte' } )
		).toBeVisible();
		await expect( map.locator( '.cf65-map__load' ) ).toBeHidden();
		expect( external ).toEqual( [] );
		await close();
	} );
} );
