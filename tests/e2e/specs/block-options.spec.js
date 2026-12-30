/**
 * Version 1.3: Farbschicht, Mindesthöhe, Schriftstärke, Deckkraft,
 * Ausblenden pro Gerät und Button-Gruppe.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const BASE_URL = process.env.WP_BASE_URL ?? 'http://localhost:8889';

const CONTENT = `<!-- wp:cf65/columns {"uniqueId":"0pt10n01","minHeight":{"desktop":"500px"},"styleOverlayColor":"#0000ff","styleOverlayOpacity":"0.8"} -->
<div class="wp-block-cf65-columns cf65-block cf65-columns cf65-0pt10n01"><!-- wp:cf65/column {"uniqueId":"0pt10n02"} -->
<div class="wp-block-cf65-column cf65-block cf65-column cf65-0pt10n02"><!-- wp:cf65/text {"uniqueId":"0pt10n03","content":"Leicht","fontWeight":"300","styleOpacity":"0.5","cf65Hide":["mobile"]} -->
<p class="wp-block-cf65-text cf65-block cf65-text cf65-0pt10n03">Leicht</p>
<!-- /wp:cf65/text --></div>
<!-- /wp:cf65/column --></div>
<!-- /wp:cf65/columns -->`;

/**
 * @param {import('@playwright/test').Locator} locator  Element.
 * @param {string}                             property CSS-Eigenschaft.
 * @param {string}                             [pseudo] Pseudo-Element.
 * @return {Promise<string>} Berechneter Wert.
 */
const css = ( locator, property, pseudo ) =>
	locator.evaluate(
		( element, [ name, part ] ) =>
			window.getComputedStyle( element, part ).getPropertyValue( name ),
		[ property, pseudo ]
	);

test.describe( 'Block-Optionen 1.3', () => {
	const created = [];

	test.afterAll( async ( { requestUtils } ) => {
		for ( const id of created ) {
			await requestUtils.rest( {
				path: `/wp/v2/posts/${ id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
	} );

	test( 'Frontend: Farbschicht, Mindesthöhe, Schrift, Sichtbarkeit', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await requestUtils.rest( {
			path: '/wp/v2/posts',
			method: 'POST',
			data: { status: 'publish', title: 'Optionen', content: CONTENT },
		} );
		created.push( post.id );
		const context = await page
			.context()
			.browser()
			.newContext( {
				baseURL: BASE_URL,
				viewport: { width: 1280, height: 900 },
				storageState: { cookies: [], origins: [] },
			} );
		const front = await context.newPage();
		await front.goto( `/?p=${ post.id }` );

		const columns = front.locator( '.cf65-0pt10n01' );
		await expect( columns ).toHaveClass( /cf65-has-overlay/ );
		expect( await css( columns, 'min-height' ) ).toBe( '500px' );
		expect( await css( columns, 'opacity', '::before' ) ).toBe( '0.8' );
		expect( await css( columns, 'background-color', '::before' ) ).toBe(
			'rgb(0, 0, 255)'
		);

		const text = front.locator( '.cf65-0pt10n03' );
		expect( await css( text, 'font-weight' ) ).toBe( '300' );
		expect( await css( text, 'opacity' ) ).toBe( '0.5' );
		await expect( text ).toBeVisible();
		await front.setViewportSize( { width: 400, height: 800 } );
		await expect( text ).toBeHidden();
		await context.close();
	} );

	test( 'Editor: Button-Gruppe einfügen und anordnen', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( { name: 'cf65/button-group' } );
		const group = editor.canvas.locator( '.cf65-button-group' );
		await expect( group.locator( '.cf65-button' ) ).toHaveCount( 2 );

		await editor.selectBlocks( group );
		await editor.openDocumentSettingsSidebar();
		await page
			.locator( '.interface-complementary-area' )
			.getByRole( 'tab', { name: /^(Block)$/ } )
			.click();
		const sidebar = page.locator( '.cf65-inspector-tabs' );
		await sidebar
			.getByRole( 'combobox', { name: 'Anordnung' } )
			.selectOption( 'column' );
		await expect
			.poll( () => css( group, 'flex-direction' ) )
			.toBe( 'column' );

		await sidebar.getByRole( 'tab', { name: 'Erweitert' } ).click();
		await sidebar.getByRole( 'button', { name: 'Sichtbarkeit' } ).click();
		await sidebar.getByRole( 'checkbox', { name: 'Tablet' } ).check();

		const block = await page.evaluate( () =>
			window.wp.data.select( 'core/block-editor' ).getSelectedBlock()
		);
		expect( block.isValid ).toBe( true );
		expect( block.attributes.direction ).toEqual( { desktop: 'column' } );
		expect( block.attributes.cf65Hide ).toEqual( [ 'tablet' ] );
	} );
} );
