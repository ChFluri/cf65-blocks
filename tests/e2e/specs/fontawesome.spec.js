/**
 * Phase 9C: Font Awesome über die API (simuliert durch
 * tests/e2e/mu-plugins/cf65-test-fontawesome.php).
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const CONNECT = '/cf65-blocks/v1/fontawesome/connect';
const NAME = 'custom-fa-fal-house';

const CONTENT = `<!-- wp:cf65/icon {"uniqueId":"fa0icon1","icon":"star"} -->
<div class="wp-block-cf65-icon cf65-block cf65-icon cf65-fa0icon1"><span class="cf65-icon-slot" data-cf65-icon="star" aria-hidden="true"></span></div>
<!-- /wp:cf65/icon -->`;

test.describe( 'Font Awesome', () => {
	const cleanup = async ( requestUtils ) => {
		await requestUtils.rest( {
			path: CONNECT,
			method: 'POST',
			data: { token: '' },
		} );
		await requestUtils
			.rest( {
				path: `/cf65-blocks/v1/icons/${ NAME }`,
				method: 'DELETE',
			} )
			.catch( () => {} );
	};

	test.beforeAll( async ( { requestUtils } ) => {
		await cleanup( requestUtils );
	} );

	test.afterAll( async ( { requestUtils } ) => {
		await cleanup( requestUtils );
	} );

	test( 'Verbinden in den Einstellungen, Token bleibt auf dem Server', async ( {
		admin,
		page,
		requestUtils,
	} ) => {
		await admin.visitAdminPage( 'options-general.php', 'page=cf65-blocks' );
		await page.getByRole( 'tab', { name: 'Icons' } ).click();
		const token = page.getByLabel( 'API-Token' );
		const connect = page.getByRole( 'button', { name: 'Verbinden' } );

		await token.fill( 'FALSCHER-TOKEN' );
		await connect.click();
		await expect(
			page.locator( '.cf65-settings__fontawesome .is-error' )
		).toContainText( 'abgelehnt' );

		await token.fill( 'E2E-KITS-ONLY' );
		await connect.click();
		await expect(
			page.locator( '.cf65-settings__fontawesome .is-error' )
		).toContainText( 'svg_icons_pro' );

		await token.fill( 'E2E-PRO-TOKEN' );
		await connect.click();
		await expect(
			page.locator( '.cf65-settings__fontawesome .is-success' )
		).toContainText( 'Free- und Pro-Icons' );

		const settings = await requestUtils.rest( {
			path: '/cf65-blocks/v1/settings',
		} );
		expect( settings.fontAwesome ).toEqual( {
			connected: true,
			pro: true,
			scopes: [
				'public',
				'kits_read',
				'svg_icons_free',
				'svg_icons_pro',
			],
		} );
		expect( JSON.stringify( settings ) ).not.toContain( 'E2E-PRO-TOKEN' );
		const exported = await requestUtils.rest( {
			path: '/cf65-blocks/v1/settings/export',
		} );
		expect( JSON.stringify( exported ) ).not.toContain( 'E2E-PRO-TOKEN' );

		await page
			.getByRole( 'button', { name: 'Verbindung trennen' } )
			.click();
		await expect( token ).toBeVisible();
	} );

	test( 'Editor: suchen, wählen, ausgeben', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		await requestUtils.rest( {
			path: CONNECT,
			method: 'POST',
			data: { token: 'E2E-PRO-TOKEN' },
		} );
		const post = await requestUtils.createPost( {
			title: 'Font Awesome',
			status: 'publish',
			content: CONTENT,
		} );

		await admin.editPost( post.id );
		await editor.selectBlocks( editor.canvas.locator( '.cf65-fa0icon1' ) );
		await editor.openDocumentSettingsSidebar();
		await page
			.locator( '.cf65-icon-picker__toggle .components-button' )
			.first()
			.click();
		await page.getByRole( 'tab', { name: 'Font Awesome' } ).click();
		await page.getByPlaceholder( 'Icons suchen …' ).fill( 'house' );
		await page
			.getByLabel( 'Stil', { exact: true } )
			.selectOption( 'classic-light' );
		await page
			.getByRole( 'button', { name: 'House', exact: true } )
			.click();

		const icon = async () =>
			( await editor.getBlocks() )[ 0 ].attributes.icon;
		await expect.poll( icon ).toBe( NAME );
		await expect(
			editor.canvas.locator( '.cf65-fa0icon1 svg path' )
		).toHaveAttribute( 'd', 'M10 10h500v400H10z' );

		// Gespeichert als eigenes Icon, auch in den Einstellungen sichtbar.
		await requestUtils.rest( {
			path: `/wp/v2/posts/${ post.id }`,
			method: 'POST',
			data: { content: await editor.getEditedPostContent() },
		} );
		await page.goto( `/?p=${ post.id }` );
		const front = page.locator( '.cf65-fa0icon1 svg.cf65-icon' );
		await expect( front ).toHaveAttribute( 'viewBox', '0 0 576 512' );
		expect( await front.innerHTML() ).toBe(
			'<path d="M10 10h500v400H10z"></path>'
		);
		// Kein Skript und keine Anfrage an Font Awesome im Frontend.
		expect( await page.content() ).not.toContain( 'fontawesome' );

		await requestUtils.rest( {
			path: `/wp/v2/posts/${ post.id }`,
			method: 'DELETE',
			params: { force: true },
		} );
	} );

	test( 'REST: Suche nur verbunden und mit gültigem Stil', async ( {
		requestUtils,
	} ) => {
		await requestUtils.rest( {
			path: CONNECT,
			method: 'POST',
			data: { token: '' },
		} );
		await expect(
			requestUtils.rest( {
				path: '/cf65-blocks/v1/fontawesome/search',
				params: { query: 'house', family: 'classic', style: 'solid' },
			} )
		).rejects.toMatchObject( { code: 'cf65_fa_disconnected' } );
		await expect(
			requestUtils.rest( {
				path: '/cf65-blocks/v1/fontawesome/search',
				params: { query: 'house', family: 'boese', style: 'solid' },
			} )
		).rejects.toMatchObject( { code: 'rest_invalid_param' } );
	} );
} );
