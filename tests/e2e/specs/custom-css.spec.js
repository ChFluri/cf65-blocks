/**
 * Phase 7C: Eigenes CSS pro Block (Tab „Erweitert“).
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const BASE_URL = process.env.WP_BASE_URL ?? 'http://localhost:8889';
const CONTRIBUTOR = {
	username: 'cf65-css-contributor',
	email: 'cf65-css-contributor@example.org',
	password: 'cf65-css-contributor-pass',
	roles: [ 'contributor' ],
};

const created = [];

/**
 * @param {Object} requestUtils Request-Utils.
 * @param {Object} data         Beitragsdaten.
 * @return {Promise<Object>} Beitrag.
 */
const createPost = async ( requestUtils, data ) => {
	const post = await requestUtils.rest( {
		path: '/wp/v2/posts',
		method: 'POST',
		data: { status: 'publish', ...data },
	} );
	created.push( post.id );
	return post;
};

/**
 * @param {string} id          uniqueId.
 * @param {string} [customCss] Eigenes CSS.
 * @return {string} Markup eines Zitat-Blocks.
 */
const quote = ( id, customCss ) =>
	`<!-- wp:cf65/blockquote ${ JSON.stringify( {
		uniqueId: id,
		content: 'Zitat',
		customCss,
	} )
		.replaceAll( '&', '\\u0026' )
		.replaceAll( '<', '\\u003c' )
		.replaceAll( '>', '\\u003e' ) } -->
<blockquote class="wp-block-cf65-blockquote cf65-block cf65-blockquote cf65-${ id }"><p class="cf65-blockquote__text">Zitat</p></blockquote>
<!-- /wp:cf65/blockquote -->`;

/**
 * @param {Object} requestUtils Request-Utils.
 * @param {number} id           Beitrag.
 * @return {Promise<Object>} Eigenes CSS nach uniqueId.
 */
async function savedCss( requestUtils, id ) {
	const { content } = await requestUtils.rest( {
		path: `/wp/v2/posts/${ id }`,
		params: { context: 'edit' },
	} );
	return Object.fromEntries(
		[ ...content.raw.matchAll( /<!-- wp:cf65\/blockquote (\{.*?\}) -->/g ) ]
			.map( ( match ) => JSON.parse( match[ 1 ] ) )
			.map( ( attrs ) => [ attrs.uniqueId, attrs.customCss ] )
	);
}

test.describe( 'Eigenes CSS', () => {
	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.deleteAllUsers();
	} );

	test.afterAll( async ( { requestUtils } ) => {
		for ( const id of created.splice( 0 ) ) {
			await requestUtils.rest( {
				path: `/wp/v2/posts/${ id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
		await requestUtils.deleteAllUsers();
	} );

	test( 'Frontend: wirkt nur im Block, Gesperrtes fehlt', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Eigenes CSS',
			content: [
				quote(
					'cssfr0n1',
					'@import url(https://evil.test/x.css);\n& > .cf65-blockquote__text { color: rgb(1, 2, 3); background: url(https://evil.test/x.png) }\n@media (max-width: 600px) { & { opacity: .5 } }\n& + blockquote { color: red } a { content: "</style><b id=evil>" }'
				),
				quote( 'cssfr0n2' ),
			].join( '\n\n' ),
		} );
		await page.goto( `/?p=${ post.id }` );

		const text = ( id ) =>
			page.locator( `.cf65-${ id } .cf65-blockquote__text` );
		await expect( text( 'cssfr0n1' ) ).toHaveCSS( 'color', 'rgb(1, 2, 3)' );
		await expect( text( 'cssfr0n2' ) ).not.toHaveCSS(
			'color',
			'rgb(1, 2, 3)'
		);
		const block = page.locator( '.cf65-cssfr0n1' );
		await expect( block ).toHaveCSS( 'opacity', '1' );
		await page.setViewportSize( { width: 500, height: 800 } );
		await expect( block ).toHaveCSS( 'opacity', '0.5' );

		const html = await page.content();
		expect( html ).not.toContain( 'evil' );
	} );

	test( 'Speichern ohne Berechtigung: Vorhandenes bleibt, Neues entfällt', async ( {
		browser,
		requestUtils,
	} ) => {
		const user = await requestUtils.createUser( CONTRIBUTOR );
		const kept = '& > .a, &:hover { top: 0 } /* "x" \\ */';
		const post = await createPost( requestUtils, {
			title: 'Rechte',
			status: 'draft',
			author: user.id,
			content: [ quote( 'csskeep1', kept ), quote( 'cssplain' ) ].join(
				'\n\n'
			),
		} );
		expect( await savedCss( requestUtils, post.id ) ).toEqual( {
			csskeep1: kept,
			cssplain: undefined,
		} );

		const context = await browser.newContext( {
			baseURL: BASE_URL,
			storageState: { cookies: [], origins: [] },
		} );
		const page = await context.newPage();
		await page.goto( '/wp-login.php' );
		await page.fill( '#user_login', CONTRIBUTOR.username );
		await page.fill( '#user_pass', CONTRIBUTOR.password );
		await page.click( '#wp-submit' );
		await page.waitForURL( /wp-admin/ );
		await page.goto( '/wp-admin/post-new.php' );
		await page.waitForFunction( () => window.wp?.apiFetch );
		const save = ( path, content ) =>
			page.evaluate(
				( [ url, value ] ) =>
					window.wp.apiFetch( {
						path: url,
						method: 'POST',
						data: { content: value },
					} ),
				[ path, content ]
			);
		const path = `/wp/v2/posts/${ post.id }`;

		// Unverändert (kses würde `&` und `>` maskieren) und verschoben.
		await save(
			path,
			[ quote( 'cssplain' ), quote( 'csskeep1', kept ) ].join( '\n\n' )
		);
		expect( await savedCss( requestUtils, post.id ) ).toEqual( {
			cssplain: undefined,
			csskeep1: kept,
		} );

		// Geändert, neu am bestehenden Block, neuer Block; auch per Autosave.
		const changed = [
			quote( 'csskeep1', '& { left: 0 }' ),
			quote( 'cssplain', '& { left: 0 }' ),
			quote( 'cssnew01', '& { left: 0 }' ),
		].join( '\n\n' );
		await save( `${ path }/autosaves`, changed );
		await save( path, changed );
		expect( await savedCss( requestUtils, post.id ) ).toEqual( {
			csskeep1: kept,
			cssplain: undefined,
			cssnew01: undefined,
		} );
		await context.close();
	} );

	test( 'Editor: Regel einfügen, Live-Vorschau, Hinweis', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Editor CSS',
			status: 'draft',
			content: quote( 'cssed1t1' ),
		} );
		await admin.editPost( post.id );
		const block = editor.canvas.locator( '.cf65-cssed1t1' );
		await editor.selectBlocks( block );
		await editor.openDocumentSettingsSidebar();
		const sidebar = page.getByRole( 'region', { name: 'Editor settings' } );
		await sidebar
			.getByRole( 'tab', { name: /^(Block)$/ } )
			.click( { force: true } );
		await sidebar.getByRole( 'tab', { name: 'Erweitert' } ).click();
		await sidebar.getByRole( 'button', { name: 'Eigenes CSS' } ).click();
		await sidebar
			.getByRole( 'button', { name: 'Zitat', exact: true } )
			.click();

		const field = sidebar.getByRole( 'textbox', { name: 'CSS' } );
		await expect( field ).toHaveValue(
			'.cf65-blockquote__text {\n\t\n}\n'
		);
		await expect( field ).toBeFocused();
		await page.keyboard.type( 'color: rgb(4, 5, 6);' );
		await expect( block.locator( '.cf65-blockquote__text' ) ).toHaveCSS(
			'color',
			'rgb(4, 5, 6)'
		);

		await page.keyboard.type( 'behavior: none;' );
		await expect(
			sidebar.locator( '.cf65-custom-css__ignored' )
		).toHaveText( [ 'behavior: none' ] );
	} );
} );
