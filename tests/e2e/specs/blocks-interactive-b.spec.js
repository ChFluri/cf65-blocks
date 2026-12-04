/**
 * Blöcke Welle 2, Gruppe 5B: Count Up, Countdown, Fortschrittsbalken und
 * -kreis.
 *
 * Beiträge entstehen per REST aus den Fixtures (gespeichertes Markup) bzw.
 * aus Block-Kommentaren (Countdown ist dynamisch).
 */
const { readFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );

const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const BASE_URL = process.env.WP_BASE_URL ?? 'http://localhost:8889';

const fixture = ( block ) =>
	readFileSync(
		join( __dirname, '../../fixtures/blocks', block, 'v1.html' ),
		'utf8'
	);

// Abstand, damit die Blöcke erst nach dem Scrollen sichtbar sind.
const SPACER =
	'<!-- wp:spacer {"height":"1600px"} -->\n<div style="height:1600px" aria-hidden="true" class="wp-block-spacer"></div>\n<!-- /wp:spacer -->';

// Sichtbar mit typografischem Apostroph (wptexturize), für Screenreader wie
// getippt (wptexturize lässt maskierte Zeichen in Ruhe).
const VISIBLE_TEXT = 'CHF 1’200+';
const SR_TEXT = "CHF 1'200+";

const NUMBERS = [
	SPACER,
	fixture( 'count-up' ),
	fixture( 'progress-bar' ),
	fixture( 'progress-circle' ),
].join( '\n\n' );

/**
 * Datum im Format des Attributs (Website-Zeitzone von wp-env: UTC).
 *
 * @param {number} offset Sekunden ab jetzt.
 * @return {string} z. B. `2027-01-01T09:30:00`.
 */
const utc = ( offset ) =>
	new Date( Date.now() + offset * 1000 ).toISOString().slice( 0, 19 );

const countdown = ( id, attributes ) =>
	`<!-- wp:cf65/countdown ${ JSON.stringify( {
		uniqueId: id,
		...attributes,
	} ) } /-->`;

/**
 * Seite als Besucher öffnen.
 *
 * @param {import('@playwright/test').Page} page      Editor-Seite.
 * @param {number}                          postId    Beitrag.
 * @param {Object}                          [options] Kontext-Optionen von Playwright.
 * @return {Promise<Object>} { front, close }.
 */
async function visit( page, postId, options = {} ) {
	const visitor = await page
		.context()
		.browser()
		.newContext( {
			baseURL: BASE_URL,
			viewport: { width: 1280, height: 900 },
			storageState: { cookies: [], origins: [] },
			// wp-scripts setzt in der Konfiguration „Bewegung reduzieren“.
			reducedMotion: 'no-preference',
			...options,
		} );
	const front = await visitor.newPage();
	await front.goto( `/?p=${ postId }` );
	return { front, close: () => visitor.close() };
}

/**
 * Anteil der Füllung an der Breite des Balkens.
 *
 * @param {import('@playwright/test').Page} front Seite.
 * @return {Promise<number>} 0–1.
 */
const barRatio = ( front ) =>
	front.evaluate( () => {
		const track = document.querySelector( '.cf65-progress-bar__track' );
		const fill = document.querySelector( '.cf65-progress-bar__fill' );
		return (
			fill.getBoundingClientRect().width /
			track.getBoundingClientRect().width
		);
	} );

test.describe( 'Blöcke Gruppe 5B (Zahlen, Fortschritt)', () => {
	test( 'Count Up und Fortschritt: zählen und füllen beim Sichtbarwerden', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await requestUtils.createPost( {
			title: 'Zahlen',
			content: NUMBERS,
			status: 'publish',
		} );
		const { front, close } = await visit( page, post.id );

		const count = front.locator( '.cf65-count-up' );
		// Screenreader lesen nur den Endwert.
		await expect( count.locator( '.cf65-sr-only' ) ).toHaveText( SR_TEXT );
		await expect( count.locator( '.cf65-count' ) ).toHaveAttribute(
			'aria-hidden',
			'true'
		);
		// Noch nicht sichtbar: Startwert, Balken leer.
		await expect( count.locator( '.cf65-count' ) ).toHaveText( 'CHF 100+' );
		await expect( count.locator( 'strong' ) ).toHaveText( '100' );
		expect( await barRatio( front ) ).toBeLessThan( 0.01 );

		await count.scrollIntoViewIfNeeded();
		await expect( count ).toHaveClass( /is-shown/ );
		await expect( count.locator( '.cf65-count' ) ).toHaveText(
			VISIBLE_TEXT,
			{ timeout: 6000 }
		);

		const bar = front.locator( '.cf65-progress-bar' );
		await bar.scrollIntoViewIfNeeded();
		await expect( bar ).toHaveClass( /is-shown/ );
		await expect
			.poll( () => barRatio( front ), { timeout: 5000 } )
			.toBeCloseTo( 0.75, 2 );
		await expect( bar.locator( '.cf65-progress-bar__value' ) ).toHaveText(
			'75 %75 %'
		);
		await expect( bar.locator( '.cf65-progress-bar__fill' ) ).toHaveCSS(
			'background-color',
			'rgb(10, 125, 44)'
		);

		const circle = front.locator( '.cf65-progress-circle' );
		await circle.scrollIntoViewIfNeeded();
		await expect( circle ).toHaveClass( /is-shown/ );
		await expect(
			circle.locator( '.cf65-progress-circle__value .cf65-count' )
		).toHaveText( '92 %', { timeout: 5000 } );
		await expect
			.poll(
				() =>
					circle
						.locator( '.cf65-progress-circle__fill' )
						.evaluate( ( element ) =>
							// z. B. „8px“ oder „calc(8px)“.
							Number.parseFloat(
								window
									.getComputedStyle( element )
									.strokeDashoffset.replace( /[^\d.]/g, '' )
							)
						),
				{ timeout: 5000 }
			)
			.toBe( 8 );
		await close();
	} );

	test( 'ohne JavaScript und bei „Bewegung reduzieren“ sofort der Endwert', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await requestUtils.createPost( {
			title: 'Zahlen statisch',
			content: NUMBERS,
			status: 'publish',
		} );

		const noJs = await visit( page, post.id, { javaScriptEnabled: false } );
		await expect(
			noJs.front.locator( '.cf65-count-up .cf65-count' )
		).toHaveText( VISIBLE_TEXT );
		expect( await barRatio( noJs.front ) ).toBeCloseTo( 0.75, 2 );
		await noJs.close();

		const reduced = await visit( page, post.id, {
			reducedMotion: 'reduce',
		} );
		const count = reduced.front.locator( '.cf65-count-up' );
		await expect( count ).toHaveClass( /is-shown/ );
		await expect( count.locator( '.cf65-count' ) ).toHaveText(
			VISIBLE_TEXT
		);
		expect( await barRatio( reduced.front ) ).toBeCloseTo( 0.75, 2 );
		await reduced.close();
	} );

	test( 'Countdown: tickt, läuft ab und zeigt den Text; ausblenden', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await requestUtils.createPost( {
			title: 'Countdown',
			content: [
				countdown( 'c0untd01', {
					date: utc( 20 ),
					expiry: 'text',
					expiredText: 'Vorbei!',
				} ),
				countdown( 'c0untd02', {
					date: utc( 3 * 86400 + 7200 ),
					showSeconds: false,
					anchor: 'aktion',
				} ),
				countdown( 'c0untd03', { date: utc( -60 ), expiry: 'hide' } ),
				countdown( 'c0untd04', { date: utc( -60 ), expiry: 'text' } ),
			].join( '\n\n' ),
			status: 'publish',
		} );
		const { front, close } = await visit( page, post.id );

		// Bald ablaufend: tickt, dann Text statt Ziffern.
		const soon = front.locator( '.cf65-c0untd01' );
		const timer = soon.getByRole( 'timer' );
		await expect( timer.locator( '.cf65-countdown__unit' ) ).toHaveCount(
			4
		);
		await expect(
			timer.locator( '.cf65-countdown__number' ).nth( 0 )
		).toHaveText( '0' );
		await expect(
			timer.locator( '.cf65-countdown__label' ).nth( 0 )
		).toHaveText( 'Tage' );
		const seconds = timer.locator( '.cf65-countdown__number' ).nth( 3 );
		const first = await seconds.textContent();
		await expect( seconds ).not.toHaveText( first ?? '', {
			timeout: 3000,
		} );
		await expect( soon.getByText( 'Vorbei!' ) ).toBeVisible( {
			timeout: 30000,
		} );
		await expect( timer ).toBeHidden();
		await expect( soon ).toHaveClass( /is-expired/ );

		// Ohne Sekunden, mit Anker.
		const later = front.locator( '#aktion' );
		await expect( later.locator( '.cf65-countdown__unit' ) ).toHaveCount(
			3
		);
		await expect(
			later.locator( '.cf65-countdown__number' ).nth( 0 )
		).toHaveText( '3' );
		await expect(
			later.locator( '.cf65-countdown__number' ).nth( 1 )
		).toHaveText( /^0[12]$/ );
		await expect( later.locator( '.cf65-sr-only' ) ).toContainText(
			'Countdown bis'
		);

		// Abgelaufen: ausgeblendet (nicht gerendert) bzw. Standardtext.
		await expect( front.locator( '.cf65-c0untd03' ) ).toHaveCount( 0 );
		await expect(
			front.locator( '.cf65-c0untd04 .cf65-countdown__expired' )
		).toHaveText( 'Abgelaufen.' );
		await close();
	} );

	test( 'alle Blöcke im Editor gültig', async ( {
		admin,
		page,
		requestUtils,
	} ) => {
		const post = await requestUtils.createPost( {
			title: 'Gruppe 5B im Editor',
			content: [
				fixture( 'count-up' ),
				fixture( 'progress-bar' ),
				fixture( 'progress-circle' ),
				countdown( 'c0untd05', { date: utc( 86400 ) } ),
			].join( '\n\n' ),
			status: 'draft',
		} );
		await admin.editPost( post.id );
		const blocks = () =>
			page.evaluate( () =>
				window.wp.data
					.select( 'core/block-editor' )
					.getBlocks()
					.map( ( block ) => ( {
						name: block.name,
						isValid: block.isValid,
					} ) )
			);
		await expect.poll( async () => ( await blocks() ).length ).toBe( 4 );
		expect(
			( await blocks() ).filter( ( block ) => ! block.isValid )
		).toEqual( [] );

		// Countdown-Vorschau im Editor: 1 Tag, tickt.
		const canvas = page.frameLocator( 'iframe[name="editor-canvas"]' );
		const numbers = canvas.locator(
			'.cf65-c0untd05 .cf65-countdown__number'
		);
		await expect( numbers ).toHaveCount( 4 );
		await expect( numbers.nth( 0 ) ).toHaveText( /^[01]$/ );
	} );
} );
