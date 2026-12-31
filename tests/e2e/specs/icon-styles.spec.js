/**
 * Icon und Icon-Button: Rahmen, Schatten, Ecken, Drehung und Hover-Effekte.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const slot =
	'<span class="cf65-icon-slot" data-cf65-icon="star" aria-hidden="true"></span>';
const icon = ( id, attributes ) =>
	`<!-- wp:cf65/icon ${ JSON.stringify( {
		uniqueId: id,
		...attributes,
	} ) } -->\n<div class="wp-block-cf65-icon cf65-block cf65-icon cf65-${ id }">${ slot }</div>\n<!-- /wp:cf65/icon -->`;
const button = ( id, attributes ) =>
	`<!-- wp:cf65/icon-button ${ JSON.stringify( {
		uniqueId: id,
		icon: 'star',
		label: 'Los',
		url: '/ziel/',
		...attributes,
	} ) } -->\n<div class="wp-block-cf65-icon-button cf65-block cf65-icon-button cf65-${ id }"><a class="cf65-icon-button__link" href="/ziel/" aria-label="Los">${ slot }</a></div>\n<!-- /wp:cf65/icon-button -->`;

test.describe( 'Icon und Icon-Button: Einstellungen', () => {
	test( 'wirken im Frontend, auch bei Hover', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPage( {
			title: 'Icon-Stile',
			status: 'publish',
			content: [
				icon( 'u0400001', {
					shapeColor: '#ff0000',
					shapeColorHover: '#00ff00',
					shapePadding: '10px',
					shapePaddingTop: { desktop: '20px', mobile: '5px' },
					shapeRadius: '8px',
					shapeRadiusTopLeft: '0',
					shapeBorderStyle: 'dashed',
					shapeBorderWidth: { desktop: '2px' },
					shapeBorderColor: '#0000ff',
					shapeBorderColorHover: '#ff00ff',
					shapeShadowHover: '0 4px 12px #000000',
					hoverEffect: 'scale(1.05)',
					iconRotate: '45deg',
					iconRotateHover: '90deg',
					iconOpacity: '0.5',
					iconOpacityHover: '1',
				} ),
				icon( 'u0400002', {
					shapeBorderWidthBottom: { desktop: '3px' },
				} ),
				icon( 'u0400003', {} ),
				button( 'u0400004', {
					padding: '10px',
					paddingLeft: { desktop: '30px', mobile: '4px' },
					borderRadius: '6px',
					borderRadiusBottomRight: '0',
					borderWidth: { desktop: '2px' },
					borderColor: '#0000ff',
					borderColorHover: '#ff00ff',
					shadow: '0 1px 2px #000000',
					backgroundColor: '#ff0000',
					backgroundColorHover: '#00ff00',
					backgroundColor2: '#0000ff',
					backgroundAngle: '45deg',
					hoverEffect: 'translateY(-4px)',
					iconRotateHover: '180deg',
				} ),
				button( 'u0400005', {} ),
			].join( '\n\n' ),
		} );
		try {
			await page.setViewportSize( { width: 1280, height: 900 } );
			await page.goto( `/?page_id=${ id }` );
			const shape = page.locator( '.cf65-u0400001 .cf65-icon-slot' );
			const svg = shape.locator( 'svg' );
			await expect( shape ).toHaveCSS( 'padding', '20px 10px 10px' );
			await expect( shape ).toHaveCSS( 'border-radius', '0px 8px 8px' );
			await expect( shape ).toHaveCSS( 'border-width', '2px' );
			await expect( shape ).toHaveCSS( 'border-style', 'dashed' );
			await expect( shape ).toHaveCSS( 'border-color', 'rgb(0, 0, 255)' );
			await expect( svg ).toHaveCSS( 'rotate', '45deg' );
			await expect( svg ).toHaveCSS( 'opacity', '0.5' );
			await shape.hover();
			await expect( shape ).toHaveCSS(
				'background-color',
				'rgb(0, 255, 0)'
			);
			await expect( shape ).toHaveCSS(
				'border-color',
				'rgb(255, 0, 255)'
			);
			await expect( shape ).toHaveCSS(
				'box-shadow',
				'rgb(0, 0, 0) 0px 4px 12px 0px'
			);
			await expect( shape ).toHaveCSS(
				'transform',
				'matrix(1.05, 0, 0, 1.05, 0, 0)'
			);
			await expect( svg ).toHaveCSS( 'rotate', '90deg' );
			await expect( svg ).toHaveCSS( 'opacity', '1' );

			await expect(
				page.locator( '.cf65-u0400002 .cf65-icon-slot' )
			).toHaveCSS( 'border-width', '0px 0px 3px' );
			const bare = page.locator( '.cf65-u0400003 .cf65-icon-slot' );
			await expect( bare ).toHaveCSS( 'border-width', '0px' );
			await expect( bare.locator( 'svg' ) ).toHaveCSS( 'rotate', 'none' );

			const link = page.locator( '.cf65-u0400004 a' );
			await expect( link ).toHaveCSS( 'padding', '10px 10px 10px 30px' );
			await expect( link ).toHaveCSS( 'border-radius', '6px 6px 0px' );
			await expect( link ).toHaveCSS( 'border-style', 'solid' );
			await expect( link ).toHaveCSS(
				'box-shadow',
				'rgb(0, 0, 0) 0px 1px 2px 0px'
			);
			await expect( link ).toHaveCSS(
				'background-image',
				'linear-gradient(45deg, rgb(255, 0, 0), rgb(0, 0, 255))'
			);
			await link.hover();
			await expect( link ).toHaveCSS(
				'background-image',
				'linear-gradient(45deg, rgb(0, 255, 0), rgb(0, 0, 255))'
			);
			await expect( link ).toHaveCSS(
				'border-color',
				'rgb(255, 0, 255)'
			);
			await expect( link ).toHaveCSS(
				'transform',
				'matrix(1, 0, 0, 1, 0, -4)'
			);
			await expect( link.locator( 'svg' ) ).toHaveCSS(
				'rotate',
				'180deg'
			);
			await expect( page.locator( '.cf65-u0400005 a' ) ).toHaveCSS(
				'border-radius',
				'50%'
			);

			await page.setViewportSize( { width: 400, height: 800 } );
			await expect( shape ).toHaveCSS( 'padding-top', '5px' );
			await expect( link ).toHaveCSS( 'padding-left', '4px' );
		} finally {
			await requestUtils.rest( {
				method: 'DELETE',
				path: `/wp/v2/pages/${ id }`,
				params: { force: true },
			} );
		}
	} );

	test( 'im Editor: Rahmen einschalten und Drehung bei Hover', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		const sidebar = page.getByRole( 'region', {
			name: 'Editor settings',
		} );
		for ( const [ name, panel, prefix ] of [
			[ 'cf65/icon', 'Grösse & Effekte', 'shapeBorder' ],
			[ 'cf65/icon-button', 'Grösse & Form', 'border' ],
		] ) {
			await editor.setContent( '' );
			await editor.insertBlock( { name } );
			await editor.openDocumentSettingsSidebar();
			await sidebar.getByRole( 'tab', { name: 'Style' } ).click();
			const opener = sidebar.getByRole( 'button', {
				name: panel,
				exact: true,
			} );
			if ( ( await opener.getAttribute( 'aria-expanded' ) ) !== 'true' ) {
				await opener.click();
			}
			await sidebar
				.getByRole( 'button', { name: 'Hover bearbeiten' } )
				.first()
				.click();
			await sidebar
				.getByRole( 'spinbutton', { name: 'Drehung (Grad)' } )
				.fill( '90' );
			await sidebar
				.getByRole( 'button', { name: 'Rahmen & Schatten' } )
				.click();
			await sidebar
				.getByRole( 'button', { name: 'Gestrichelt' } )
				.or( sidebar.getByRole( 'radio', { name: 'Gestrichelt' } ) )
				.click();
			const [ block ] = await editor.getBlocks();
			expect( block.attributes ).toMatchObject( {
				iconRotateHover: '90deg',
				[ `${ prefix }Style` ]: 'dashed',
				[ `${ prefix }Width` ]: { desktop: '1px' },
			} );
		}
	} );
} );
