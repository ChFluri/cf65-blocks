/**
 * Version 1.4: Links auf Bild, Icon und ganzer Spalte.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const PERMALINK = {
	source: 'current-post',
	provider: 'core',
	field: 'permalink',
};
const text = ( content ) => ( { name: 'cf65/text', attributes: { content } } );

test.describe( 'Links', () => {
	const created = [];

	test.afterAll( async ( { requestUtils } ) => {
		for ( const [ type, id ] of created ) {
			await requestUtils.rest( {
				path: `/wp/v2/${ type }/${ id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
	} );

	test( 'Bild: Seite im Link-Feld suchen, Klick öffnet sie', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		const target = await requestUtils.createPage( {
			title: 'Zielseite Linkfeld',
			status: 'publish',
		} );
		created.push( [ 'pages', target.id ] );

		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'cf65/image',
			attributes: { url: '/wp-includes/images/w-logo-blue.png' },
		} );
		await editor.openDocumentSettingsSidebar();
		const sidebar = page.getByRole( 'region', { name: 'Editor settings' } );
		await sidebar
			.locator( '.cf65-inspector-tabs' )
			.getByRole( 'button', { name: 'Link', exact: true } )
			.click();
		await sidebar.getByLabel( 'URL', { exact: true } ).fill( 'Zielseite' );
		await page
			.getByRole( 'option', { name: /Zielseite Linkfeld/ } )
			.click();
		// Bild ohne Alternativtext: Hinweis, weil der Link keinen Namen hat.
		await expect(
			sidebar.locator( '.components-notice.is-warning' )
		).toBeVisible();

		const postId = await editor.publishPost();
		created.push( [ 'posts', postId ] );
		await page.goto( `/?p=${ postId }` );
		await page.locator( '.cf65-image a > img' ).click();
		await expect(
			page.getByRole( 'heading', { name: 'Zielseite Linkfeld' } ).first()
		).toBeVisible();

		await admin.editPost( postId );
		const valid = await page.evaluate( () =>
			window.wp.data
				.select( 'core/block-editor' )
				.getBlocks()
				.map( ( { isValid } ) => isValid )
		);
		expect( valid ).toEqual( [ true ] );
	} );

	test( 'Spalte: ganze Fläche, eigene Links darin bleiben', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'cf65/columns',
			innerBlocks: [
				{
					name: 'cf65/column',
					attributes: {
						linkUrl: '#spalte',
						linkLabel: 'Zur Spalte',
						minHeight: { desktop: '300px' },
					},
					innerBlocks: [
						text( 'Inhalt' ),
						{
							name: 'cf65/button',
							attributes: { content: 'Knopf', url: '#knopf' },
						},
						{
							name: 'cf65/columns',
							innerBlocks: [
								{
									name: 'cf65/column',
									attributes: { linkUrl: '#innen' },
									innerBlocks: [ text( 'Innen' ) ],
								},
							],
						},
					],
				},
				{
					name: 'cf65/column',
					attributes: { dynamic: { linkUrl: PERMALINK } },
					innerBlocks: [ text( 'Dynamisch' ) ],
				},
			],
		} );
		const postId = await editor.publishPost();
		created.push( [ 'posts', postId ] );

		await page.goto( `/?p=${ postId }` );
		const outer = page.locator( '.cf65-column' ).first();
		await outer.click( { position: { x: 5, y: 295 } } );
		await expect( page ).toHaveURL( /#spalte$/ );
		const box = await page.getByText( 'Inhalt' ).boundingBox();
		await page.mouse.click( box.x + 5, box.y + box.height / 2 );
		await expect( page ).toHaveURL( /#spalte$/ );
		await page.getByRole( 'link', { name: 'Knopf' } ).click();
		await expect( page ).toHaveURL( /#knopf$/ );
		const inner = await page.getByText( 'Innen' ).boundingBox();
		await page.mouse.click( inner.x + 5, inner.y + inner.height / 2 );
		await expect( page ).toHaveURL( /#innen$/ );

		await expect(
			page.getByRole( 'link', { name: 'Zur Spalte' } )
		).toHaveCount( 1 );
		const dynamic = page.locator( '.cf65-column__link' ).nth( 2 );
		await expect( dynamic ).toHaveAttribute( 'href', /^https?:/ );
	} );

	test( 'Icon: Link behält die Icon-Farbe, unerlaubte Adresse entfällt', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		for ( const linkUrl of [ '#icon', 'javascript:alert(1)' ] ) {
			await editor.insertBlock( {
				name: 'cf65/icon',
				attributes: { label: 'Start', color: '#ff0000', linkUrl },
			} );
		}
		const postId = await editor.publishPost();
		created.push( [ 'posts', postId ] );

		await page.goto( `/?p=${ postId }` );
		const link = page.locator( '.cf65-icon a' );
		await expect( link ).toHaveCount( 1 );
		await expect( link ).toHaveCSS( 'color', 'rgb(255, 0, 0)' );
		await page.getByRole( 'link', { name: 'Start' } ).click();
		await expect( page ).toHaveURL( /#icon$/ );
	} );
} );
