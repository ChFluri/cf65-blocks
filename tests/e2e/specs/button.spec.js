/**
 * Button: Icon, Rahmen, Verlauf, Breite, Schatten und Hover-Effekt.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const button = ( id, attributes ) => {
	const inner = attributes.icon
		? `<span class="cf65-icon-slot" data-cf65-icon="${ attributes.icon }" aria-hidden="true"></span><span class="cf65-button__text">Los</span>`
		: 'Los';
	return `<!-- wp:cf65/button ${ JSON.stringify( {
		uniqueId: id,
		content: 'Los',
		url: '/ziel/',
		...attributes,
	} ) } -->\n<div class="wp-block-cf65-button cf65-block cf65-button cf65-${ id }"><a class="cf65-button__link" href="/ziel/">${ inner }</a></div>\n<!-- /wp:cf65/button -->`;
};

test.describe( 'Button: Einstellungen', () => {
	test( 'wirken im Frontend, auch bei Hover', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPage( {
			title: 'Button',
			status: 'publish',
			content: [
				button( 'u0300001', {
					icon: 'phone',
					iconPosition: 'row-reverse',
					iconSize: { desktop: '30px', mobile: '16px' },
					iconGap: '12px',
					iconColor: '#ff0000',
					iconColorHover: '#00ff00',
					borderStyle: 'dashed',
					borderWidth: { desktop: '2px' },
					borderWidthTop: { desktop: '6px' },
					borderColor: '#0000ff',
					borderColorHover: '#ff00ff',
					borderRadius: '10px',
					borderRadiusTopLeft: '0',
					shadowHover: '0 4px 12px #000000',
					hoverEffect: 'translateY(-4px)',
				} ),
				button( 'u0300002', {
					width: { desktop: '100%' },
					backgroundColor: '#ff0000',
					backgroundColor2: '#0000ff',
					backgroundAngle: '45deg',
				} ),
				button( 'u0300003', { borderWidthBottom: { desktop: '3px' } } ),
				button( 'u0300004', {} ),
			].join( '\n\n' ),
		} );
		try {
			await page.setViewportSize( { width: 1280, height: 900 } );
			await page.goto( `/?page_id=${ id }` );
			const link = ( name ) =>
				page.locator( `.cf65-${ name } .cf65-button__link` );

			const first = link( 'u0300001' );
			const slot = first.locator( '.cf65-icon-slot' );
			await expect( first ).toHaveCSS( 'border-width', '6px 2px 2px' );
			await expect( first ).toHaveCSS( 'border-style', 'dashed' );
			await expect( first ).toHaveCSS( 'border-color', 'rgb(0, 0, 255)' );
			await expect( first ).toHaveCSS( 'border-radius', '0px 10px 10px' );
			await expect( first ).toHaveCSS( 'column-gap', '12px' );
			await expect( slot.locator( 'svg' ) ).toHaveCSS( 'width', '30px' );
			await expect( slot ).toHaveCSS( 'color', 'rgb(255, 0, 0)' );
			const text = first.locator( '.cf65-button__text' );
			expect( ( await slot.boundingBox() ).x ).toBeGreaterThan(
				( await text.boundingBox() ).x
			);

			await first.hover();
			await expect( slot ).toHaveCSS( 'color', 'rgb(0, 255, 0)' );
			await expect( first ).toHaveCSS(
				'border-color',
				'rgb(255, 0, 255)'
			);
			await expect( first ).toHaveCSS(
				'transform',
				'matrix(1, 0, 0, 1, 0, -4)'
			);
			await expect( first ).toHaveCSS(
				'box-shadow',
				'rgb(0, 0, 0) 0px 4px 12px 0px'
			);

			const wide = link( 'u0300002' );
			await expect( wide ).toHaveCSS(
				'background-image',
				'linear-gradient(45deg, rgb(255, 0, 0), rgb(0, 0, 255))'
			);
			await expect( wide ).toHaveCSS( 'text-align', 'center' );
			const parent = await page.locator( '.cf65-u0300002' ).boundingBox();
			expect( ( await wide.boundingBox() ).width ).toBeCloseTo(
				parent.width,
				0
			);

			await expect( link( 'u0300003' ) ).toHaveCSS(
				'border-width',
				'0px 0px 3px'
			);
			await expect( link( 'u0300004' ) ).toHaveCSS(
				'display',
				'inline-block'
			);

			await page.setViewportSize( { width: 400, height: 800 } );
			await expect( slot.locator( 'svg' ) ).toHaveCSS( 'width', '16px' );
		} finally {
			await requestUtils.rest( {
				method: 'DELETE',
				path: `/wp/v2/pages/${ id }`,
				params: { force: true },
			} );
		}
	} );

	test( 'im Editor: Icon wählen und Rahmen einschalten', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'cf65/button',
			attributes: { content: 'Los', url: '/ziel/' },
		} );
		await editor.openDocumentSettingsSidebar();
		const sidebar = page.getByRole( 'region', {
			name: 'Editor settings',
		} );
		await sidebar
			.getByRole( 'button', { name: 'Icon', exact: true } )
			.click();
		await sidebar.locator( '.cf65-icon-picker button' ).first().click();
		await page.locator( '.cf65-icon-picker__item' ).first().click();
		await expect(
			editor.canvas.locator( '.cf65-button__link > .cf65-icon-slot svg' )
		).toBeVisible();
		await sidebar.getByRole( 'tab', { name: 'Style' } ).click();
		await sidebar
			.getByRole( 'button', { name: 'Rahmen & Schatten' } )
			.click();
		await sidebar
			.getByRole( 'button', { name: 'Gestrichelt' } )
			.or( sidebar.getByRole( 'radio', { name: 'Gestrichelt' } ) )
			.click();
		const [ block ] = await editor.getBlocks();
		expect( block.attributes ).toMatchObject( {
			content: 'Los',
			borderStyle: 'dashed',
			borderWidth: { desktop: '1px' },
		} );
		expect( await editor.getEditedPostContent() ).toContain(
			'<span class="cf65-button__text">Los</span></a>'
		);
	} );
} );
