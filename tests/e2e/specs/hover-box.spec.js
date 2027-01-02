/**
 * „Auf die umgebende Box reagieren“: Hover-Werte gelten, sobald die Maus auf
 * der nächsten Spalte ist, aber nicht schon bei einer weiter aussen. Dazu
 * Zoom der Bild-Box und die Einstellung im Editor.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const IMAGE = 'https://example.org/bild.jpg';

let pageId;
test.afterEach( async ( { requestUtils } ) => {
	if ( pageId ) {
		await requestUtils.rest( {
			method: 'DELETE',
			path: `/wp/v2/pages/${ pageId }`,
			params: { force: true },
		} );
		pageId = undefined;
	}
} );

test( 'Hover der umgebenden Spalte', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	await admin.createNewPost();
	const text = {
		name: 'cf65/text',
		attributes: {
			content: 'Innen',
			textColor: '#111111',
			textColorHover: '#ff0000',
			styleOpacity: '0.5',
			styleOpacityHover: '1',
			styleHoverParent: true,
		},
	};
	await editor.insertBlock( {
		name: 'cf65/columns',
		innerBlocks: [
			{
				name: 'cf65/column',
				attributes: { padding: { desktop: '60px' } },
				innerBlocks: [
					{
						name: 'cf65/columns',
						innerBlocks: [
							{
								name: 'cf65/column',
								attributes: { padding: { desktop: '60px' } },
								innerBlocks: [
									text,
									{
										name: 'cf65/image',
										attributes: {
											url: IMAGE,
											imageHeight: { desktop: '50px' },
											zoomHover: '1.5',
											styleHoverParent: true,
										},
									},
								],
							},
						],
					},
				],
			},
		],
	} );
	await editor.insertBlock( {
		name: 'cf65/image-box',
		attributes: { zoomHover: '1.2' },
		innerBlocks: [ text ],
	} );
	const { id } = await requestUtils.createPage( {
		title: 'Hover',
		status: 'publish',
		content: await editor.getEditedPostContent(),
	} );
	pageId = id;
	await page.goto( `/?page_id=${ id }` );
	await page.mouse.move( 0, 0 );

	const column = page.locator( '.cf65-column .cf65-column' );
	const inner = column.getByText( 'Innen' );
	const image = column.locator( '.cf65-image__frame > img' );
	await expect( inner ).toHaveCSS( 'color', 'rgb(17, 17, 17)' );
	await expect( inner ).toHaveCSS( 'opacity', '0.5' );

	// Rand der äusseren Spalte: noch nicht.
	const outer = page.locator( '.cf65-column' ).first();
	await outer.hover( { position: { x: 10, y: 10 } } );
	await expect( inner ).toHaveCSS( 'color', 'rgb(17, 17, 17)' );

	// Rand der inneren Spalte, nicht auf dem Text.
	await column.hover( { position: { x: 10, y: 10 } } );
	await expect( inner ).toHaveCSS( 'color', 'rgb(255, 0, 0)' );
	await expect( inner ).toHaveCSS( 'opacity', '1' );
	await expect( image ).toHaveCSS(
		'transform',
		'matrix(1.5, 0, 0, 1.5, 0, 0)'
	);

	const box = page.locator( '.cf65-image-box' );
	await box.hover( { position: { x: 5, y: 5 } } );
	await expect( box.getByText( 'Innen' ) ).toHaveCSS(
		'color',
		'rgb(255, 0, 0)'
	);
	await expect
		.poll( () =>
			box.evaluate(
				( element ) =>
					element.ownerDocument.defaultView.getComputedStyle(
						element,
						'::after'
					).transform
			)
		)
		.toBe( 'matrix(1.2, 0, 0, 1.2, 0, 0)' );
	await expect( inner ).toHaveCSS( 'color', 'rgb(17, 17, 17)' );
} );

test( 'Einstellung im Tab „Erweitert“', async ( { admin, editor, page } ) => {
	await admin.createNewPost();
	await editor.insertBlock( {
		name: 'cf65/text',
		attributes: { content: 'Text' },
	} );
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.getByRole( 'region', { name: 'Editor settings' } );
	await sidebar.getByRole( 'tab', { name: 'Erweitert' } ).click();
	await sidebar.getByRole( 'button', { name: 'Hover', exact: true } ).click();
	await sidebar.getByLabel( 'Auf die umgebende Box reagieren' ).check();
	const [ block ] = await editor.getBlocks();
	expect( block.attributes.styleHoverParent ).toBe( true );
} );
