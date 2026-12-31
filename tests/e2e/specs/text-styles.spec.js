/**
 * Text, Überschrift, Untertitel: Typografie, Verlauf, Schatten, Blockbreite.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const block = ( name, tag, id, attributes ) =>
	`<!-- wp:cf65/${ name } ${ JSON.stringify( {
		uniqueId: id,
		content: 'Beispiel',
		...attributes,
	} ) } -->\n<${ tag } class="wp-block-cf65-${ name } cf65-block cf65-${ name } cf65-${ id }">Beispiel</${ tag }>\n<!-- /wp:cf65/${ name } -->`;

test.describe( 'Text und Überschrift: Einstellungen', () => {
	test( 'wirken im Frontend', async ( { page, requestUtils } ) => {
		const { id } = await requestUtils.createPage( {
			title: 'Text',
			status: 'publish',
			content: [
				block( 'text', 'p', 't0400001', {
					fontSize: { desktop: '20px' },
					lineHeight: { desktop: '2', mobile: '1.2' },
					letterSpacing: '-0.5px',
					textTransform: 'uppercase',
					fontStyle: 'italic',
					textDecoration: 'underline',
					fontFamily: 'var(--cf65-font-mono)',
					textShadow: '0 2px 4px #ff0000',
					textShadowHover: 'none',
					styleMaxWidth: { desktop: '300px' },
					styleBlockAlign: 'auto 0',
				} ),
				block( 'heading', 'h2', 't0400002', {
					textColor: '#ff0000',
					textColorHover: '#00ff00',
					textColor2: '#0000ff',
					textGradientAngle: '45deg',
				} ),
				block( 'subtitle', 'p', 't0400003', {
					letterSpacing: '1px',
					textTransform: 'none',
				} ),
			].join( '\n\n' ),
		} );
		try {
			await page.setViewportSize( { width: 1280, height: 900 } );
			await page.goto( `/?page_id=${ id }` );
			const text = page.locator( '.cf65-t0400001' );
			for ( const [ property, value ] of [
				[ 'line-height', '40px' ],
				[ 'letter-spacing', '-0.5px' ],
				[ 'text-transform', 'uppercase' ],
				[ 'font-style', 'italic' ],
				[ 'text-decoration-line', 'underline' ],
				[ 'font-family', /^ui-monospace/ ],
				[ 'text-shadow', 'rgb(255, 0, 0) 0px 2px 4px' ],
				[ 'width', '300px' ],
			] ) {
				await expect( text ).toHaveCSS( property, value );
			}

			// Ganz rechts im umgebenden Element.
			const gap = await text.evaluate( ( element ) => {
				const parent = element.parentElement;
				const { paddingRight } = window.getComputedStyle( parent );
				return (
					parent.getBoundingClientRect().right -
					parseFloat( paddingRight ) -
					element.getBoundingClientRect().right
				);
			} );
			expect( gap ).toBeCloseTo( 0, 0 );

			const heading = page.locator( '.cf65-t0400002' );
			await expect( heading ).toHaveCSS(
				'background-image',
				'linear-gradient(45deg, rgb(255, 0, 0), rgb(0, 0, 255))'
			);
			await expect( heading ).toHaveCSS( 'background-clip', 'text' );
			await heading.hover();
			await expect( heading ).toHaveCSS(
				'background-image',
				'linear-gradient(45deg, rgb(0, 255, 0), rgb(0, 0, 255))'
			);
			await text.hover();
			await expect( text ).toHaveCSS( 'text-shadow', 'none' );

			const subtitle = page.locator( '.cf65-t0400003' );
			await expect( subtitle ).toHaveCSS( 'letter-spacing', '1px' );
			await expect( subtitle ).toHaveCSS( 'text-transform', 'none' );

			await page.setViewportSize( { width: 400, height: 800 } );
			await expect( text ).toHaveCSS( 'line-height', '24px' );
		} finally {
			await requestUtils.rest( {
				method: 'DELETE',
				path: `/wp/v2/pages/${ id }`,
				params: { force: true },
			} );
		}
	} );

	test( 'im Editor einstellen; bleiben beim Umwandeln', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'cf65/text',
			attributes: { content: 'Beispiel' },
		} );
		await editor.openDocumentSettingsSidebar();
		const sidebar = page.getByRole( 'region', {
			name: 'Editor settings',
		} );
		await sidebar.getByRole( 'tab', { name: 'Style' } ).click();
		const panel = sidebar.getByRole( 'button', { name: 'Typografie' } );
		if ( ( await panel.getAttribute( 'aria-expanded' ) ) === 'false' ) {
			await panel.click();
		}
		await sidebar
			.getByRole( 'spinbutton', { name: 'Zeilenhöhe' } )
			.fill( '1.2' );
		await sidebar
			.getByRole( 'combobox', { name: 'Schriftart' } )
			.selectOption( 'var(--cf65-font-serif)' );
		const text = editor.canvas.locator( '.cf65-text' );
		await expect( text ).toHaveCSS( 'font-family', /^Georgia/ );

		await page.evaluate( () => {
			const { data, blocks } = window.wp;
			const store = data.select( 'core/block-editor' );
			const [ source ] = store.getBlocks();
			data.dispatch( 'core/block-editor' ).replaceBlocks(
				source.clientId,
				blocks.switchToBlockType( source, 'cf65/heading' )
			);
		} );
		const [ heading ] = await editor.getBlocks();
		expect( heading.name ).toBe( 'cf65/heading' );
		expect( heading.attributes ).toMatchObject( {
			content: 'Beispiel',
			lineHeight: { desktop: '1.2' },
			fontFamily: 'var(--cf65-font-serif)',
		} );
	} );
} );
