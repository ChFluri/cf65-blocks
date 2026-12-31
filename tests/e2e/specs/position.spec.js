/**
 * Position: Versatz, Ebene, absolut im umgebenden Block, haftend, Überlauf.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const text = ( id, attributes ) =>
	`<!-- wp:cf65/text ${ JSON.stringify( {
		uniqueId: id,
		content: id,
		...attributes,
	} ) } -->\n<p class="wp-block-cf65-text cf65-block cf65-text cf65-${ id }">${ id }</p>\n<!-- /wp:cf65/text -->`;

test.describe( 'Position', () => {
	test( 'wirkt im Frontend pro Gerät', async ( { page, requestUtils } ) => {
		const { id } = await requestUtils.createPage( {
			title: 'Position',
			status: 'publish',
			content: [
				text( 'p0300001', {
					styleOffsetTop: { desktop: '-30px', mobile: '0' },
					styleZIndex: { desktop: '3' },
					styleOverflow: 'hidden',
				} ),
				text( 'p0300002', {
					stylePosition: { desktop: 'sticky' },
					styleOffsetTop: { desktop: '10px' },
				} ),
				`<!-- wp:cf65/columns {"uniqueId":"p0300003"} -->\n<div class="wp-block-cf65-columns cf65-block cf65-columns cf65-p0300003"><!-- wp:cf65/column {"uniqueId":"p0300004","minHeight":{"desktop":"300px"}} -->\n<div class="wp-block-cf65-column cf65-block cf65-column cf65-p0300004">${ text(
					'p0300005',
					{
						stylePosition: {
							desktop: 'absolute',
							mobile: 'static',
						},
						styleOffsetRight: { desktop: '20px' },
						styleOffsetBottom: { desktop: '10px' },
						// Ohne Absatzabstand des Themes, den `bottom` mitzählt.
						styleMarginBottom: { desktop: '0' },
					}
				) }</div>\n<!-- /wp:cf65/column --></div>\n<!-- /wp:cf65/columns -->`,
			].join( '\n\n' ),
		} );
		await page.setViewportSize( { width: 1280, height: 900 } );
		await page.goto( `/?page_id=${ id }` );
		const moved = page.locator( '.cf65-p0300001' );
		await expect( moved ).toHaveCSS( 'position', 'relative' );
		await expect( moved ).toHaveCSS( 'top', '-30px' );
		await expect( moved ).toHaveCSS( 'z-index', '3' );
		await expect( moved ).toHaveCSS( 'overflow', 'hidden' );
		await expect( page.locator( '.cf65-p0300002' ) ).toHaveCSS(
			'position',
			'sticky'
		);

		const absolute = page.locator( '.cf65-p0300005' );
		const [ outer, inner ] = await Promise.all( [
			page.locator( '.cf65-p0300004' ).boundingBox(),
			absolute.boundingBox(),
		] );
		expect(
			Math.abs( outer.x + outer.width - inner.x - inner.width - 20 )
		).toBeLessThan( 2 );
		expect(
			Math.abs( outer.y + outer.height - inner.y - inner.height - 10 )
		).toBeLessThan( 2 );

		await page.setViewportSize( { width: 390, height: 900 } );
		await expect( moved ).toHaveCSS( 'top', '0px' );
		await expect( absolute ).toHaveCSS( 'position', 'static' );
		await requestUtils.rest( {
			method: 'DELETE',
			path: `/wp/v2/pages/${ id }`,
			params: { force: true },
		} );
	} );

	test( 'Seitenleiste und Vorschau im Editor', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'cf65/text',
			attributes: { content: 'Text' },
		} );
		await editor.openDocumentSettingsSidebar();
		const sidebar = page.locator( '.cf65-inspector-tabs' );
		await sidebar.getByRole( 'tab', { name: 'Erweitert' } ).click();
		await sidebar
			.getByRole( 'button', { name: 'Position', exact: true } )
			.click();
		await sidebar
			.getByRole( 'spinbutton', { name: 'Versatz, oben' } )
			.fill( '-15' );
		await sidebar
			.getByRole( 'spinbutton', { name: 'Ebene (z-index)' } )
			.fill( '7' );
		const block = editor.canvas.locator( '.cf65-text' );
		await expect( block ).toHaveCSS( 'top', '-15px' );
		await expect( block ).toHaveCSS( 'z-index', '7' );
		await sidebar
			.getByRole( 'combobox', { name: 'Position' } )
			.selectOption( 'absolute' );
		await expect( block ).toHaveCSS( 'position', 'absolute' );
		await expect( block ).toHaveClass( /cf65-is-absolute/ );
	} );
} );
