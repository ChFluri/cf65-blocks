/**
 * Phase 8A: Einstellungsseite, globale Farben und Typografie.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const PATH = '/cf65-blocks/v1/settings';

const CONTENT = `<!-- wp:cf65/heading {"uniqueId":"gl0bal01","content":"Global"} -->
<h2 class="wp-block-cf65-heading cf65-block cf65-heading cf65-gl0bal01">Global</h2>
<!-- /wp:cf65/heading -->

<!-- wp:cf65/heading {"uniqueId":"gl0bal02","content":"Eigen","fontSize":{"desktop":"20px"},"textColor":"var(\\u002d\\u002dcf65-color-primaer)"} -->
<h2 class="wp-block-cf65-heading cf65-block cf65-heading cf65-gl0bal02">Eigen</h2>
<!-- /wp:cf65/heading -->`;

const RED = { slug: 'primaer', name: 'Primär', color: '#ff0000' };
const TYPOGRAPHY = { h2: { fontSize: { desktop: '60px' } } };

test.describe( 'Einstellungen', () => {
	let post;

	const save = ( requestUtils, data ) =>
		requestUtils.rest( { path: PATH, method: 'POST', data } );
	const reset = ( requestUtils ) =>
		save( requestUtils, {
			global: { colors: [], typography: {} },
			options: { autoRecovery: true, coreConditions: true },
		} );

	test.beforeAll( async ( { requestUtils } ) => {
		await reset( requestUtils );
		post = await requestUtils.createPost( {
			title: 'Globale Stile',
			status: 'publish',
			content: CONTENT,
		} );
	} );

	test.afterAll( async ( { requestUtils } ) => {
		await reset( requestUtils );
		await requestUtils.rest( {
			path: `/wp/v2/posts/${ post.id }`,
			method: 'DELETE',
			params: { force: true },
		} );
	} );

	test( 'Seite: speichern, Wirkung ohne Neuspeichern', async ( {
		admin,
		page,
		requestUtils,
	} ) => {
		await admin.visitAdminPage( 'options-general.php', 'page=cf65-blocks' );
		await page.getByLabel( 'Neue Farbe' ).fill( 'Primär' );
		await page.getByRole( 'button', { name: 'Farbe hinzufügen' } ).click();
		await expect( page.locator( '.cf65-settings__colors' ) ).toContainText(
			'var(--cf65-color-primaer)'
		);
		await page.getByRole( 'tab', { name: 'Typografie' } ).click();
		await page.getByRole( 'button', { name: 'Überschrift 2' } ).click();
		await page.getByLabel( 'Schriftgrösse Desktop' ).fill( '60' );
		await page.getByRole( 'button', { name: 'Speichern' } ).click();
		await expect(
			page.locator( '.components-notice.is-success' )
		).toBeVisible();
		const saved = await requestUtils.rest( { path: PATH } );
		expect( saved.global ).toEqual( {
			colors: [ { ...RED, color: '#1e1e1e' } ],
			typography: TYPOGRAPHY,
		} );

		await page.goto( `/?p=${ post.id }` );
		const own = page.locator( '.cf65-gl0bal02' );
		await expect( page.locator( '.cf65-gl0bal01' ) ).toHaveCSS(
			'font-size',
			'60px'
		);
		// Einstellung am Block hat Vorrang.
		await expect( own ).toHaveCSS( 'font-size', '20px' );
		await expect( own ).toHaveCSS( 'color', 'rgb(30, 30, 30)' );

		// Farbe ändern: wirkt ohne Neuspeichern des Beitrags.
		await save( requestUtils, {
			global: { colors: [ RED ], typography: TYPOGRAPHY },
		} );
		await page.reload();
		await expect( own ).toHaveCSS( 'color', 'rgb(255, 0, 0)' );
	} );

	test( 'Editor: Farbe in der Palette, Palette des Themes bleibt', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		await save( requestUtils, {
			global: { colors: [ RED ], typography: TYPOGRAPHY },
		} );
		await admin.editPost( post.id );
		await expect( editor.canvas.locator( '.cf65-gl0bal01' ) ).toHaveCSS(
			'font-size',
			'60px'
		);
		const own = editor.canvas.locator( '.cf65-gl0bal02' );
		await expect( own ).toHaveCSS( 'color', 'rgb(255, 0, 0)' );
		await expect( own ).toHaveCSS( 'font-size', '20px' );
		const palette = await page.evaluate(
			() =>
				window.wp.data.select( 'core/block-editor' ).getSettings()
					.__experimentalFeatures.color.palette.theme
		);
		expect( palette.length ).toBeGreaterThan( 1 );
		expect( palette.at( -1 ) ).toMatchObject( {
			slug: 'cf65-primaer',
			color: 'var(--cf65-color-primaer)',
		} );
	} );

	test( 'REST: nur mit Berechtigung', async ( { playwright } ) => {
		const visitor = await playwright.request.newContext( {
			baseURL: process.env.WP_BASE_URL ?? 'http://localhost:8889',
			storageState: { cookies: [], origins: [] },
		} );
		const url = `/?rest_route=${ PATH }`;
		expect( ( await visitor.get( url ) ).status() ).toBe( 401 );
		expect(
			( await visitor.post( url, { data: { debug: true } } ) ).status()
		).toBe( 401 );
		await visitor.dispose();
	} );
} );
