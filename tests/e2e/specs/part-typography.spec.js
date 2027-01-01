/**
 * Typografie einzelner Textteile: Zitat, Inhaltsverzeichnis, Countdown,
 * Zahlen-Box und Mehr anzeigen.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const styles = ( part ) => ( {
	[ `${ part }Size` ]: { desktop: '30px', mobile: '20px' },
	[ `${ part }Weight` ]: '300',
	[ `${ part }LineHeight` ]: { desktop: '2' },
	[ `${ part }Spacing` ]: '2px',
	[ `${ part }Transform` ]: 'uppercase',
	[ `${ part }Style` ]: 'italic',
} );
const block = ( name, attributes, inner ) =>
	`<!-- wp:cf65/${ name } ${ JSON.stringify( attributes ) } ${
		inner ? `-->\n${ inner }\n<!-- /wp:cf65/${ name } -->` : '/-->'
	}`;

test.describe( 'Typografie einzelner Textteile', () => {
	let id;
	test.afterEach( async ( { requestUtils } ) => {
		if ( id ) {
			await requestUtils.rest( {
				method: 'DELETE',
				path: `/wp/v2/pages/${ id }`,
				params: { force: true },
			} );
			id = undefined;
		}
	} );

	test( 'wirkt im Frontend, pro Gerät', async ( { page, requestUtils } ) => {
		const text =
			'<!-- wp:paragraph -->\n<p>Text</p>\n<!-- /wp:paragraph -->';
		( { id } = await requestUtils.createPage( {
			title: 'Typografie',
			status: 'publish',
			content: [
				block( 'table-of-contents', {
					uniqueId: 'f0970001',
					...styles( 'title' ),
					...styles( 'link' ),
				} ),
				'<!-- wp:heading -->\n<h2 class="wp-block-heading">Titel</h2>\n<!-- /wp:heading -->',
				block(
					'blockquote',
					{
						uniqueId: 'f0970002',
						fontSize: { desktop: '30px', mobile: '20px' },
						...Object.fromEntries(
							Object.entries( styles( 'quote' ) ).slice( 1 )
						),
						...styles( 'citation' ),
					},
					'<blockquote class="wp-block-cf65-blockquote cf65-block cf65-blockquote cf65-f0970002"><p class="cf65-blockquote__text">Zitat</p><cite class="cf65-blockquote__cite">Quelle</cite></blockquote>'
				),
				block( 'countdown', {
					uniqueId: 'f0970003',
					date: '2099-01-01T00:00:00',
					boxBorderWidth: '3px',
					boxBorderColor: '#ff0000',
					...styles( 'number' ),
					...styles( 'label' ),
				} ),
				block(
					'number-box',
					{
						uniqueId: 'f0970004',
						number: '250',
						...styles( 'number' ),
					},
					`<div class="wp-block-cf65-number-box cf65-block cf65-number-box cf65-f0970004"><p class="cf65-number-box__number">250</p>${ text }</div>`
				),
				block(
					'expand',
					{
						uniqueId: 'f0970005',
						collapsedHeight: { desktop: '40px' },
						buttonHoverColor: '#ff0000',
						...styles( 'button' ),
					},
					`<div class="wp-block-cf65-expand cf65-block cf65-expand cf65-f0970005"><div class="cf65-expand__content">${ text.repeat(
						9
					) }</div></div>`
				),
			].join( '\n\n' ),
		} ) );
		await page.goto( `/?page_id=${ id }` );
		const parts = [
			'.cf65-toc__title',
			'.cf65-toc__list a',
			'.cf65-blockquote__text',
			'.cf65-blockquote__cite',
			'.cf65-countdown__number',
			'.cf65-countdown__label',
			'.cf65-number-box__number',
			'.cf65-expand__toggle',
		];
		for ( const part of parts ) {
			const element = page.locator( part ).first();
			await expect( element, part ).toHaveCSS( 'font-size', '30px' );
			await expect( element, part ).toHaveCSS( 'font-weight', '300' );
			await expect( element, part ).toHaveCSS( 'line-height', '60px' );
			await expect( element, part ).toHaveCSS( 'letter-spacing', '2px' );
			await expect( element, part ).toHaveCSS(
				'text-transform',
				'uppercase'
			);
			await expect( element, part ).toHaveCSS( 'font-style', 'italic' );
		}
		await expect(
			page.locator( '.cf65-countdown__unit' ).first()
		).toHaveCSS( 'border', '3px solid rgb(255, 0, 0)' );
		const toggle = page.locator( '.cf65-expand__toggle' );
		await toggle.hover();
		await expect( toggle ).toHaveCSS( 'color', 'rgb(255, 0, 0)' );

		await page.setViewportSize( { width: 400, height: 800 } );
		for ( const part of parts ) {
			await expect( page.locator( part ).first(), part ).toHaveCSS(
				'font-size',
				'20px'
			);
		}
	} );

	test( 'im Editor einstellen', async ( { admin, editor, page } ) => {
		await admin.createNewPost();
		await editor.insertBlock( { name: 'cf65/blockquote' } );
		await editor.openDocumentSettingsSidebar();
		const sidebar = page.getByRole( 'region', { name: 'Editor settings' } );
		await sidebar.getByRole( 'tab', { name: 'Style' } ).click();
		const panel = sidebar.getByRole( 'button', {
			name: 'Quelle',
			exact: true,
		} );
		if ( ( await panel.getAttribute( 'aria-expanded' ) ) !== 'true' ) {
			await panel.click();
		}
		await sidebar
			.getByRole( 'combobox', { name: 'Schriftstärke' } )
			.selectOption( '600' );
		await expect
			.poll( async () => ( await editor.getBlocks() )[ 0 ].attributes )
			.toMatchObject( { citationWeight: '600' } );
	} );
} );
