/**
 * Stile des Posts-Blocks: Typografie, Eintrag, Bild und Button.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

test.describe( 'Posts-Block, Stile', () => {
	const posts = [];
	let page0;

	test.beforeAll( async ( { requestUtils } ) => {
		for ( const title of [ 'Stil A', 'Stil B' ] ) {
			const { id } = await requestUtils.rest( {
				method: 'POST',
				path: '/wp/v2/posts',
				data: { title, content: 'Inhalt', status: 'publish' },
			} );
			posts.push( id );
		}
	} );

	test.afterAll( async ( { requestUtils } ) => {
		for ( const path of [
			...posts.map( ( id ) => `/wp/v2/posts/${ id }` ),
			...( page0 ? [ `/wp/v2/pages/${ page0 }` ] : [] ),
		] ) {
			await requestUtils.rest( {
				method: 'DELETE',
				path,
				params: { force: true },
			} );
		}
	} );

	test( 'wirken im Frontend, pro Gerät und bei Hover', async ( {
		page,
		requestUtils,
	} ) => {
		const block = ( attrs ) =>
			`<!-- wp:cf65/posts ${ JSON.stringify( {
				include: posts,
				elements: [ 'title', 'date', 'excerpt', 'button' ],
				...attrs,
			} ) } /-->`;
		const { id } = await requestUtils.createPage( {
			title: 'Beiträge Stile',
			status: 'publish',
			content: [
				block( {
					uniqueId: 'f0980001',
					titleSize: { desktop: '30px', mobile: '20px' },
					metaTransform: 'uppercase',
					excerptStyle: 'italic',
					buttonWeight: '300',
					textAlign: { desktop: 'center', mobile: 'end' },
					itemBorderWidth: '3px',
					itemBorderColor: '#00ff00',
					itemBorderColorHover: '#ff0000',
					itemShadow: '0 2px 4px 0 #000000',
					titleColorHover: '#ff0000',
					buttonBackground: '#0000ff',
					buttonBackgroundHover: '#ff0000',
					buttonRadius: '5px',
				} ),
				block( { uniqueId: 'f0980002' } ),
			].join( '\n\n' ),
		} );
		page0 = id;
		await page.goto( `/?page_id=${ id }` );
		const styled = page.locator( '.cf65-f0980001' );
		const part = ( name ) =>
			styled.locator( `.cf65-posts__${ name }` ).first();
		const item = part( 'item' );
		const button = part( 'button' );
		await expect( part( 'title' ) ).toHaveCSS( 'font-size', '30px' );
		await expect( part( 'meta' ) ).toHaveCSS(
			'text-transform',
			'uppercase'
		);
		await expect( part( 'excerpt' ) ).toHaveCSS( 'font-style', 'italic' );
		await expect( part( 'card' ) ).toHaveCSS( 'text-align', 'center' );
		await expect( button ).toHaveCSS( 'align-self', 'center' );
		await expect( button ).toHaveCSS( 'font-weight', '300' );
		await expect( button ).toHaveCSS( 'border-radius', '5px' );
		await expect( button ).toHaveCSS( 'text-decoration-line', 'none' );
		await expect( button ).not.toHaveCSS( 'padding-left', '0px' );
		await expect( item ).toHaveCSS( 'border', '3px solid rgb(0, 255, 0)' );
		await expect( item ).not.toHaveCSS( 'box-shadow', 'none' );

		await button.hover();
		await expect( button ).toHaveCSS(
			'background-color',
			'rgb(255, 0, 0)'
		);
		await expect( item ).toHaveCSS( 'border-color', 'rgb(255, 0, 0)' );
		const link = part( 'title' ).locator( 'a' );
		await link.hover();
		await expect( link ).toHaveCSS( 'color', 'rgb(255, 0, 0)' );

		// Ohne Angaben bleibt alles wie bisher.
		const plain = page.locator( '.cf65-f0980002' );
		const plainButton = plain.locator( '.cf65-posts__button' ).first();
		await expect( plainButton ).toHaveCSS( 'padding', '0px' );
		const box = await plainButton.boundingBox();
		const body = await plain
			.locator( '.cf65-posts__body' )
			.first()
			.boundingBox();
		expect( box.x ).toBeCloseTo( body.x, 0 );
		expect( box.width ).toBeLessThan( body.width * 0.8 );
		await expect( plainButton ).toHaveCSS( 'font-weight', '600' );

		await page.setViewportSize( { width: 400, height: 800 } );
		await expect( part( 'title' ) ).toHaveCSS( 'font-size', '20px' );
		await expect( part( 'card' ) ).toHaveCSS( 'text-align', 'end' );
	} );

	test( 'im Editor einstellen', async ( { admin, editor, page } ) => {
		await admin.createNewPost();
		await editor.insertBlock( { name: 'cf65/posts' } );
		await editor.openDocumentSettingsSidebar();
		const sidebar = page.getByRole( 'region', { name: 'Editor settings' } );
		await sidebar.getByRole( 'tab', { name: 'Style' } ).click();
		const open = async ( name ) => {
			const panel = sidebar.getByRole( 'button', { name, exact: true } );
			if ( ( await panel.getAttribute( 'aria-expanded' ) ) !== 'true' ) {
				await panel.click();
			}
		};
		await open( 'Bild' );
		await sidebar
			.getByRole( 'combobox', { name: 'Bildformat' } )
			.selectOption( '1/1' );
		await sidebar
			.getByRole( 'spinbutton', { name: 'Zoom bei Hover' } )
			.fill( '1.2' );
		await expect
			.poll( async () => ( await editor.getBlocks() )[ 0 ].attributes )
			.toMatchObject( { imageRatio: '1/1', imageZoomHover: '1.2' } );
	} );
} );
