/**
 * Blöcke Welle 2, Gruppe 5A: Accordion, Tabs, Mehr anzeigen.
 *
 * Beiträge entstehen per REST aus den Fixtures (gespeichertes Markup) –
 * so prüft der Test genau das, was in der Datenbank steht.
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

const paragraph = ( id, content ) =>
	`<!-- wp:cf65/text {"uniqueId":"${ id }","content":"${ content }"} -->\n<p class="wp-block-cf65-text cf65-block cf65-text cf65-${ id }">${ content }</p>\n<!-- /wp:cf65/text -->`;

// Langer Inhalt (gekürzt auf 6em) mit einem Link ganz unten.
const LONG_EXPAND = `<!-- wp:cf65/expand {"uniqueId":"3xp4nd02","collapsedHeight":{"desktop":"6em"}} -->
<div class="wp-block-cf65-expand cf65-block cf65-expand cf65-3xp4nd02"><div class="cf65-expand__content">${ [
	1, 2, 3, 4, 5, 6, 7, 8,
]
	.map( ( n ) =>
		paragraph( `l0ngt3x${ n }`, `Absatz ${ n } mit etwas Text.` )
	)
	.join(
		'\n\n'
	) }\n\n<!-- wp:cf65/text {"uniqueId":"l1nkt3xt","content":"\\u003ca href=\\u0022#ende\\u0022\\u003eLink unten\\u003c/a\\u003e"} -->\n<p class="wp-block-cf65-text cf65-block cf65-text cf65-l1nkt3xt"><a href="#ende">Link unten</a></p>\n<!-- /wp:cf65/text --></div></div>
<!-- /wp:cf65/expand -->`;

/**
 * Seite als Besucher öffnen.
 *
 * @param {import('@playwright/test').Page} page          Editor-Seite.
 * @param {number}                          postId        Beitrag.
 * @param {Object}                          [options]     Kontext-Optionen.
 * @param {boolean}                         [options.js]  JavaScript an.
 * @param {string}                          [options.url] Zusatz zur URL.
 * @return {Promise<Object>} { front, close }.
 */
async function visit( page, postId, { js = true, url = '' } = {} ) {
	const visitor = await page
		.context()
		.browser()
		.newContext( {
			baseURL: BASE_URL,
			viewport: { width: 1280, height: 900 },
			javaScriptEnabled: js,
			storageState: { cookies: [], origins: [] },
		} );
	const front = await visitor.newPage();
	await front.goto( `/?p=${ postId }${ url }` );
	return { front, close: () => visitor.close() };
}

const moduleSources = ( front ) =>
	front.evaluate( () =>
		Array.from(
			document.querySelectorAll( 'script[type="module"][src]' ),
			( script ) => script.getAttribute( 'src' )
		)
	);

test.describe( 'Blöcke Gruppe 5A (interaktiv)', () => {
	test( 'Accordion: exklusiv ohne JavaScript-Modul, Tastatur', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await requestUtils.createPost( {
			title: 'Accordion',
			content: fixture( 'accordion' ),
			status: 'publish',
		} );
		const { front, close } = await visit( page, post.id );

		const items = front.locator( '.cf65-accordion > details' );
		await expect( items ).toHaveCount( 2 );
		await expect( items.nth( 0 ) ).toHaveAttribute(
			'name',
			'cf65-accordion-acc0rd01'
		);
		await expect( items.nth( 1 ) ).toHaveAttribute(
			'name',
			'cf65-accordion-acc0rd01'
		);
		await expect( items.nth( 0 ) ).toHaveAttribute( 'open', '' );
		await expect(
			items.nth( 0 ).locator( 'summary > h2.cf65-accordion-item__title' )
		).toHaveText( 'Erste Frage' );
		// Icon des Accordions (plus) im Platzhalter jedes Eintrags.
		await expect( items.locator( 'summary svg' ) ).toHaveCount( 2 );
		await expect(
			items.nth( 0 ).locator( '.cf65-accordion-item__summary' )
		).toHaveCSS( 'color', 'rgb(18, 52, 86)' );

		// Zweiten öffnen (Tastatur) → erster schliesst (exklusiv).
		await items.nth( 1 ).locator( 'summary' ).focus();
		await front.keyboard.press( 'Enter' );
		await expect( items.nth( 1 ) ).toHaveAttribute( 'open', '' );
		await expect( items.nth( 0 ) ).not.toHaveAttribute( 'open' );

		// Kein Skript-Modul für Accordions nötig.
		const modules = await moduleSources( front );
		expect(
			modules.filter( ( src ) => /cf65-blocks/.test( src ) )
		).toEqual( [] );
		await close();
	} );

	test( 'Tabs: Reiterleiste, ARIA, Tastatur, Anker; ohne JS Abschnitte', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await requestUtils.createPost( {
			title: 'Tabs',
			content: fixture( 'tabs' ),
			status: 'publish',
		} );
		const { front, close } = await visit( page, post.id );

		const tabs = front.locator( '.cf65-tabs' );
		const list = tabs.locator( ':scope > [role="tablist"]' );
		await expect( list ).toHaveAttribute( 'aria-orientation', 'vertical' );
		const buttons = list.getByRole( 'tab' );
		await expect( buttons ).toHaveCount( 2 );
		await expect( buttons.nth( 0 ) ).toHaveText( 'Erster Tab' );
		await expect( buttons.nth( 0 ).locator( 'em' ) ).toHaveText( 'Tab' );

		// Start-Tab 2 (activeTab: 1); sein Panel behält den Anker als ID.
		const panels = tabs.locator( ':scope > [role="tabpanel"]' );
		await expect( buttons.nth( 1 ) ).toHaveAttribute(
			'aria-selected',
			'true'
		);
		await expect( buttons.nth( 1 ) ).toHaveAttribute(
			'aria-controls',
			'zweiter'
		);
		await expect( panels.nth( 1 ) ).toHaveAttribute( 'id', 'zweiter' );
		await expect( panels.nth( 1 ) ).toBeVisible();
		await expect( panels.nth( 0 ) ).toBeHidden();
		const firstId = await panels.nth( 0 ).getAttribute( 'id' );
		await expect( buttons.nth( 0 ) ).toHaveAttribute(
			'aria-controls',
			firstId
		);
		await expect( panels.nth( 0 ) ).toHaveAttribute(
			'aria-labelledby',
			await buttons.nth( 0 ).getAttribute( 'id' )
		);
		// Überschrift im Panel ersetzt der Reiter.
		await expect(
			panels.nth( 1 ).locator( '.cf65-tab__title' )
		).toBeHidden();
		// Nur der aktive Reiter ist per Tab-Taste erreichbar.
		await expect( buttons.nth( 0 ) ).toHaveAttribute( 'tabindex', '-1' );

		// Maus.
		await buttons.nth( 0 ).click();
		await expect( panels.nth( 0 ) ).toBeVisible();
		await expect( panels.nth( 1 ) ).toBeHidden();
		await expect( buttons.nth( 0 ) ).toHaveAttribute(
			'aria-selected',
			'true'
		);

		// Tastatur: ↓ zum nächsten (mit Fokus), Pos1 zum ersten.
		await buttons.nth( 0 ).focus();
		await front.keyboard.press( 'ArrowDown' );
		await expect( buttons.nth( 1 ) ).toBeFocused();
		await expect( panels.nth( 1 ) ).toBeVisible();
		await expect( buttons.nth( 1 ) ).toHaveAttribute( 'tabindex', '0' );
		await front.keyboard.press( 'Home' );
		await expect( buttons.nth( 0 ) ).toBeFocused();
		await expect( panels.nth( 0 ) ).toBeVisible();

		// Anker in der URL öffnet den passenden Tab.
		await front.evaluate( () => ( window.location.hash = 'zweiter' ) );
		await expect( panels.nth( 1 ) ).toBeVisible();

		// Skript-Modul der Tabs ist geladen.
		expect(
			( await moduleSources( front ) ).some( ( src ) =>
				src.includes( 'tabs/view' )
			)
		).toBe( true );
		await close();

		// Ohne JavaScript: alle Abschnitte mit Überschrift, keine Reiter.
		const noJs = await visit( page, post.id, { js: false } );
		const plain = noJs.front.locator( '.cf65-tabs' );
		await expect( plain.locator( '[role="tablist"]' ) ).toBeHidden();
		await expect( plain.locator( '.cf65-tab' ) ).toHaveCount( 2 );
		for ( const index of [ 0, 1 ] ) {
			await expect(
				plain.locator( '.cf65-tab' ).nth( index )
			).toBeVisible();
			await expect(
				plain.locator( '.cf65-tab__title' ).nth( index )
			).toBeVisible();
		}
		await noJs.close();
	} );

	test( 'Mehr anzeigen: kürzen, aufklappen, Fokus; ohne JS alles sichtbar', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await requestUtils.createPost( {
			title: 'Mehr anzeigen',
			content: `${ LONG_EXPAND }\n\n${ fixture( 'expand' ) }`,
			status: 'publish',
		} );
		const { front, close } = await visit( page, post.id );

		const [ long, short ] = [
			front.locator( '.cf65-3xp4nd02' ),
			front.locator( '.cf65-3xp4nd01' ),
		];
		const content = long.locator( ':scope > .cf65-expand__content' );
		const toggle = long.locator( ':scope > .cf65-expand__toggle' );
		await expect( toggle ).toHaveAttribute( 'aria-expanded', 'false' );
		await expect( toggle ).toHaveAttribute(
			'aria-controls',
			await content.getAttribute( 'id' )
		);
		await expect( toggle ).toHaveAccessibleName( 'Mehr anzeigen' );
		const fontSize = parseFloat(
			await content.evaluate(
				( el ) => window.getComputedStyle( el ).fontSize
			)
		);
		const collapsed = ( await content.boundingBox() ).height;
		expect( collapsed ).toBeCloseTo( 6 * fontSize, 0 );

		await toggle.click();
		await expect( toggle ).toHaveAttribute( 'aria-expanded', 'true' );
		await expect( toggle ).toHaveAccessibleName( 'Weniger anzeigen' );
		await expect
			.poll( async () => ( await content.boundingBox() ).height )
			.toBeGreaterThan( collapsed * 2 );
		await toggle.click();
		await expect( toggle ).toHaveAttribute( 'aria-expanded', 'false' );

		// Tab-Taste auf den Link im abgeschnittenen Teil klappt auf.
		await content.getByRole( 'link', { name: 'Link unten' } ).focus();
		await expect( toggle ).toHaveAttribute( 'aria-expanded', 'true' );

		// Kurzer Inhalt: kein Button; nur „Weiterlesen“ ohne Zuklappen.
		const shortToggle = short.locator( '.cf65-expand__toggle' );
		await expect( short ).toHaveClass( /is-short/ );
		await expect( shortToggle ).toBeHidden();
		await expect( shortToggle ).toHaveText( 'Weiterlesen' );
		await close();

		const noJs = await visit( page, post.id, { js: false } );
		const plain = noJs.front.locator( '.cf65-3xp4nd02' );
		await expect( plain.locator( '.cf65-expand__toggle' ) ).toBeHidden();
		await expect(
			plain.getByRole( 'link', { name: 'Link unten' } )
		).toBeVisible();
		await noJs.close();
	} );

	test( 'alle Blöcke im Editor gültig', async ( {
		admin,
		page,
		requestUtils,
	} ) => {
		const post = await requestUtils.createPost( {
			title: 'Gruppe 5A im Editor',
			content: [
				fixture( 'accordion' ),
				fixture( 'tabs' ),
				LONG_EXPAND,
			].join( '\n\n' ),
			status: 'draft',
		} );
		await admin.editPost( post.id );
		const blocks = () =>
			page.evaluate( () => {
				const flat = ( list ) =>
					list.flatMap( ( block ) => [
						{ name: block.name, isValid: block.isValid },
						...flat( block.innerBlocks ),
					] );
				return flat(
					window.wp.data.select( 'core/block-editor' ).getBlocks()
				);
			} );
		await expect
			.poll( async () => ( await blocks() ).length )
			.toBeGreaterThan( 15 );
		expect(
			( await blocks() ).filter( ( block ) => ! block.isValid )
		).toEqual( [] );

		// Editor-Reiterleiste: Titel der Tabs, Klick wechselt den Inhalt.
		const canvas = page.frameLocator( 'iframe[name="editor-canvas"]' );
		const editorTabs = canvas.locator( '.cf65-tabs .cf65-tabs__tab' );
		await expect( editorTabs ).toHaveCount( 2 );
		await editorTabs.nth( 0 ).click();
		await expect(
			canvas.getByText( 'Inhalt eins', { exact: true } )
		).toBeVisible();
	} );
} );
