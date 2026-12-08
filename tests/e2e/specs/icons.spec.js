/**
 * Phase 8C: eigene Icons.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const PATH = '/cf65-blocks/v1/icons';
const NAME = 'custom-e2e-logo';
const SVG =
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" onload="window.cf65Pwned=1"><path fill="#f00" d="M1 1h18v18H1z"/></svg>';

const CONTENT = `<!-- wp:cf65/icon {"uniqueId":"cust0m01","icon":"${ NAME }"} -->
<div class="wp-block-cf65-icon cf65-block cf65-icon cf65-cust0m01"><span class="cf65-icon-slot" data-cf65-icon="${ NAME }" aria-hidden="true"></span></div>
<!-- /wp:cf65/icon -->`;

const file = ( name, content ) => ( {
	name,
	mimeType: 'image/svg+xml',
	buffer: Buffer.from( content ),
} );

test.describe( 'Eigene Icons', () => {
	let post;

	const remove = ( requestUtils ) =>
		requestUtils
			.rest( { path: `${ PATH }/${ NAME }`, method: 'DELETE' } )
			.catch( () => {} );

	test.beforeAll( async ( { requestUtils } ) => {
		await remove( requestUtils );
		post = await requestUtils.createPost( {
			title: 'Eigene Icons',
			status: 'publish',
			content: CONTENT,
		} );
	} );

	test.afterAll( async ( { requestUtils } ) => {
		await remove( requestUtils );
		await requestUtils.rest( {
			path: `/wp/v2/posts/${ post.id }`,
			method: 'DELETE',
			params: { force: true },
		} );
	} );

	test( 'hochladen, wählen, ausgeben, löschen', async ( {
		admin,
		editor,
		page,
	} ) => {
		const settings = async () => {
			await admin.visitAdminPage(
				'options-general.php',
				'page=cf65-blocks'
			);
			await page.getByRole( 'tab', { name: 'Icons' } ).click();
		};
		await settings();
		await page
			.locator( '.cf65-settings__tab input[type="file"]' )
			.setInputFiles( [
				file( 'e2e-logo.svg', SVG ),
				file(
					'boese.svg',
					'<svg viewBox="0 0 9 9"><script>1</script></svg>'
				),
			] );
		const item = page
			.locator( '.cf65-settings__icons li' )
			.filter( { hasText: 'e2e logo' } );
		await expect( item.locator( 'svg path' ) ).toHaveAttribute(
			'd',
			'M1 1h18v18H1z'
		);
		await expect(
			page.locator( '.cf65-settings__tab .components-notice.is-error' )
		).toContainText( 'boese.svg' );

		// Frontend: nur Formen, keine Farbe und kein Skript.
		const front = page.locator( '.cf65-cust0m01 svg.cf65-icon' );
		await page.goto( `/?p=${ post.id }` );
		await expect( front ).toHaveAttribute( 'viewBox', '0 0 20 20' );
		expect( await front.innerHTML() ).toBe(
			'<path d="M1 1h18v18H1z"></path>'
		);
		expect( await page.evaluate( () => window.cf65Pwned ) ).toBeUndefined();

		// Editor: Vorschau und Auswahl.
		await admin.editPost( post.id );
		const block = editor.canvas.locator( '.cf65-cust0m01' );
		await expect( block.locator( 'svg path' ) ).toHaveCount( 1 );
		await editor.selectBlocks( block );
		await editor.openDocumentSettingsSidebar();
		await page
			.locator( '.cf65-icon-picker__toggle .components-button' )
			.first()
			.click();
		await page.getByRole( 'tab', { name: 'Allgemein' } ).click();
		await page
			.getByRole( 'button', { name: 'heart', exact: true } )
			.click();
		const icon = async () =>
			( await editor.getBlocks() )[ 0 ].attributes.icon;
		expect( await icon() ).toBe( 'heart' );
		await page
			.locator( '.cf65-icon-picker__toggle .components-button' )
			.first()
			.click();
		await page.getByRole( 'tab', { name: 'Eigene' } ).click();
		await page
			.getByRole( 'button', { name: 'e2e logo', exact: true } )
			.click();
		expect( await icon() ).toBe( NAME );

		// Löschen: Block bleibt gültig, zeigt kein Icon.
		page.on( 'dialog', ( dialog ) => dialog.accept() );
		await settings();
		await item.getByRole( 'button' ).click();
		await expect( item ).toHaveCount( 0 );
		await page.goto( `/?p=${ post.id }` );
		await expect( page.locator( '.cf65-cust0m01' ) ).toHaveCount( 1 );
		await expect( front ).toHaveCount( 0 );
		await admin.editPost( post.id );
		await expect( block ).toBeVisible();
		const valid = await page.evaluate(
			() =>
				window.wp.data.select( 'core/block-editor' ).getBlocks()[ 0 ]
					.isValid
		);
		expect( valid ).toBe( true );
		// Nicht automatisch repariert: Markup unverändert.
		expect( await editor.getEditedPostContent() ).toBe( CONTENT );
	} );

	test( 'REST: nur mit Berechtigung', async ( { playwright } ) => {
		const visitor = await playwright.request.newContext( {
			baseURL: process.env.WP_BASE_URL ?? 'http://localhost:8889',
			storageState: { cookies: [], origins: [] },
		} );
		const response = await visitor.post( `/?rest_route=${ PATH }`, {
			data: { label: 'x', svg: SVG },
		} );
		expect( response.status() ).toBe( 401 );
		await visitor.dispose();
	} );
} );
