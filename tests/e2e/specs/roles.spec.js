/**
 * Phase 9A: Role Manager (gesperrte Blöcke und ausgeblendete Panels).
 *
 * Die Tests laufen als Administrator; gesperrt wird deshalb für die Rolle
 * „administrator“ und danach zurückgesetzt.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const PATH = '/cf65-blocks/v1/settings';

const CONTENT = `<!-- wp:cf65/heading {"uniqueId":"r0les001","content":"Rollen","customCss":"\\u0026 { color: rgb(1, 2, 3); }"} -->
<h2 class="wp-block-cf65-heading cf65-block cf65-heading cf65-r0les001">Rollen</h2>
<!-- /wp:cf65/heading -->`;

test.describe( 'Role Manager', () => {
	const reset = ( requestUtils ) =>
		requestUtils.rest( {
			path: PATH,
			method: 'POST',
			data: { roles: {} },
		} );

	test.afterAll( async ( { requestUtils } ) => {
		await reset( requestUtils );
	} );

	test( 'Seite: sperren und speichern', async ( {
		admin,
		page,
		requestUtils,
	} ) => {
		await reset( requestUtils );
		await admin.visitAdminPage( 'options-general.php', 'page=cf65-blocks' );
		await page.getByRole( 'tab', { name: 'Rollen' } ).click();
		await page
			.getByRole( 'combobox', { name: 'Rolle' } )
			.selectOption( 'administrator' );
		await page.getByRole( 'checkbox', { name: 'Eigenes CSS' } ).uncheck();
		await page
			.getByRole( 'checkbox', { name: 'Bewegungseffekte' } )
			.uncheck();
		await page
			.getByRole( 'checkbox', { name: 'Landkarte', exact: true } )
			.uncheck();
		await page.getByRole( 'button', { name: 'Speichern' } ).click();
		await expect(
			page.locator( '.components-notice.is-success' )
		).toBeVisible();

		const saved = await requestUtils.rest( { path: PATH } );
		expect( saved.roles ).toEqual( {
			administrator: {
				blocks: [ 'cf65/map' ],
				panels: [ 'customCss', 'motion' ],
			},
		} );
		expect( saved.blockList ).toContainEqual( {
			name: 'cf65/map',
			title: 'Landkarte',
		} );
		// Unterblöcke folgen ihrem Elternblock.
		expect( saved.blockList.map( ( { name } ) => name ) ).not.toContain(
			'cf65/accordion-item'
		);

		// Unbekannte Rollen, Panels und fremde Blöcke fallen weg.
		const cleaned = await requestUtils.rest( {
			path: PATH,
			method: 'POST',
			data: {
				roles: {
					gibtsnicht: { panels: [ 'motion' ] },
					editor: {
						blocks: [ 'core/paragraph', 'cf65/hero' ],
						panels: [ 'boese' ],
					},
				},
			},
		} );
		expect( cleaned.roles ).toEqual( {
			editor: { blocks: [ 'cf65/hero' ], panels: [] },
		} );
	} );

	test( 'Editor: Block und Panels fehlen, Werte wirken weiter', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		await requestUtils.rest( {
			path: PATH,
			method: 'POST',
			data: {
				roles: {
					administrator: {
						blocks: [ 'cf65/map' ],
						panels: [ 'customCss', 'motion' ],
					},
				},
			},
		} );
		const post = await requestUtils.createPost( {
			title: 'Rollen',
			status: 'draft',
			content: CONTENT,
		} );
		await admin.editPost( post.id );

		const supports = await page.evaluate( () => {
			const { select } = window.wp.data;
			return {
				map: select( 'core/blocks' ).getBlockType( 'cf65/map' ).supports
					.inserter,
				hero: select( 'core/blocks' ).getBlockType( 'cf65/hero' )
					.supports.inserter,
				inserter: select( 'core/block-editor' )
					.getInserterItems()
					.map( ( { name } ) => name )
					.filter( ( name ) =>
						[ 'cf65/map', 'cf65/hero' ].includes( name )
					),
			};
		} );
		expect( supports ).toEqual( {
			map: false,
			hero: undefined,
			inserter: [ 'cf65/hero' ],
		} );

		const block = editor.canvas.locator( '.cf65-r0les001' );
		// Gespeichertes CSS wirkt weiter.
		await expect( block ).toHaveCSS( 'color', 'rgb(1, 2, 3)' );
		await editor.selectBlocks( block );
		await editor.openDocumentSettingsSidebar();
		const sidebar = page.getByRole( 'region', { name: 'Editor settings' } );
		await sidebar
			.getByRole( 'tab', { name: /^(Block)$/ } )
			.click( { force: true } );
		await sidebar.getByRole( 'tab', { name: 'Erweitert' } ).click();
		await expect(
			sidebar.getByRole( 'button', { name: 'Bedingte Anzeige' } )
		).toBeVisible();
		await expect(
			sidebar.getByRole( 'button', { name: 'Transformieren' } )
		).toBeVisible();
		await expect(
			sidebar.getByRole( 'button', { name: 'Eigenes CSS' } )
		).toHaveCount( 0 );
		await expect(
			sidebar.getByRole( 'button', { name: 'Bewegungseffekte' } )
		).toHaveCount( 0 );

		await requestUtils.rest( {
			path: `/wp/v2/posts/${ post.id }`,
			method: 'DELETE',
			params: { force: true },
		} );
	} );
} );
