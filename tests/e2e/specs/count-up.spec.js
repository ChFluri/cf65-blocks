/**
 * Count Up: Typografie, Verlauf und Hover.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const countUp = ( id, attributes ) =>
	`<!-- wp:cf65/count-up ${ JSON.stringify( {
		uniqueId: id,
		number: '1200+',
		...attributes,
	} ) } -->\n<p class="wp-block-cf65-count-up cf65-block cf65-count-up cf65-${ id }">1200+</p>\n<!-- /wp:cf65/count-up -->`;

test.describe( 'Count Up: Einstellungen', () => {
	test( 'wirken im Frontend, gezählt wird bis zum Endwert', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPage( {
			title: 'Count-Stile',
			status: 'publish',
			content: [
				countUp( 'u0600001', {
					duration: 0.1,
					numberSize: { desktop: '60px', mobile: '30px' },
					numberColor: '#ff0000',
					textColorHover: '#00ff00',
					fontWeight: '300',
					fontStyle: 'italic',
					lineHeight: { desktop: '2' },
					letterSpacing: '2px',
				} ),
				countUp( 'u0600002', {
					duration: 0.1,
					numberColor: '#ff0000',
					textColor2: '#0000ff',
				} ),
				countUp( 'u0600003', {} ),
			].join( '\n\n' ),
		} );
		try {
			await page.setViewportSize( { width: 1280, height: 900 } );
			await page.goto( `/?page_id=${ id }` );
			const first = page.locator( '.cf65-u0600001' );
			await expect( first.locator( '.cf65-count' ) ).toHaveText(
				'1200+'
			);
			await expect( first ).toHaveCSS( 'font-size', '60px' );
			await expect( first ).toHaveCSS( 'font-weight', '300' );
			await expect( first ).toHaveCSS( 'font-style', 'italic' );
			await expect( first ).toHaveCSS( 'line-height', '120px' );
			await expect( first ).toHaveCSS( 'letter-spacing', '2px' );
			await expect( first ).toHaveCSS( 'color', 'rgb(255, 0, 0)' );
			await first.hover();
			await expect( first ).toHaveCSS( 'color', 'rgb(0, 255, 0)' );

			const gradient = page.locator( '.cf65-u0600002' );
			await expect( gradient ).toHaveCSS(
				'background-image',
				/rgb\(0, 0, 255\)/
			);
			await expect( gradient.locator( '.cf65-count' ) ).toHaveCSS(
				'-webkit-text-fill-color',
				'rgba(0, 0, 0, 0)'
			);
			await expect( page.locator( '.cf65-u0600003' ) ).toHaveCSS(
				'font-weight',
				'700'
			);

			await page.setViewportSize( { width: 400, height: 800 } );
			await expect( first ).toHaveCSS( 'font-size', '30px' );
		} finally {
			await requestUtils.rest( {
				method: 'DELETE',
				path: `/wp/v2/pages/${ id }`,
				params: { force: true },
			} );
		}
	} );

	test( 'im Editor: Grösse und Farbe behalten ihre Attribute', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'cf65/count-up',
			attributes: { number: '1200+', numberSize: { desktop: '40px' } },
		} );
		await editor.openDocumentSettingsSidebar();
		const sidebar = page.getByRole( 'region', {
			name: 'Editor settings',
		} );
		await sidebar.getByRole( 'tab', { name: 'Style' } ).click();
		const panel = sidebar.getByRole( 'button', {
			name: 'Typografie',
			exact: true,
		} );
		if ( ( await panel.getAttribute( 'aria-expanded' ) ) !== 'true' ) {
			await panel.click();
		}
		const size = sidebar.getByRole( 'spinbutton', {
			name: 'Schriftgrösse',
		} );
		await expect( size ).toHaveValue( '40' );
		await size.fill( '64' );
		await sidebar.getByLabel( 'Schriftstärke' ).selectOption( '300' );
		const [ block ] = await editor.getBlocks();
		expect( block.attributes ).toMatchObject( {
			numberSize: { desktop: '64px' },
			fontWeight: '300',
		} );
		expect( block.attributes.fontSize ).toBeUndefined();
	} );
} );
