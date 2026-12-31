/**
 * Spalten und Spalte: Seiten einzeln, Inhaltsbreite, Anordnung und
 * Ausrichtung der Blöcke, Zeilenabstand, Radius pro Ecke.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const text = ( id, content ) =>
	`<!-- wp:cf65/text {"uniqueId":"${ id }"} -->\n<p class="wp-block-cf65-text cf65-text cf65-${ id }">${ content }</p>\n<!-- /wp:cf65/text -->`;

const column = ( id, attributes, inner ) =>
	`<!-- wp:cf65/column ${ JSON.stringify( {
		uniqueId: id,
		...attributes,
	} ) } -->\n<div class="wp-block-cf65-column cf65-column cf65-${ id }">${ inner }</div>\n<!-- /wp:cf65/column -->`;

const columns = ( id, attributes, align, inner ) =>
	`<!-- wp:cf65/columns ${ JSON.stringify( {
		uniqueId: id,
		...( align && { align } ),
		...attributes,
	} ) } -->\n<div class="wp-block-cf65-columns${
		align ? ` align${ align }` : ''
	} cf65-columns cf65-${ id }">${ inner }</div>\n<!-- /wp:cf65/columns -->`;

const box = ( page, selector ) =>
	page.locator( selector ).evaluate( ( element ) => {
		const rect = element.getBoundingClientRect();
		return {
			left: rect.left,
			right: rect.right,
			top: rect.top,
			bottom: rect.bottom,
			width: rect.width,
		};
	} );

test.describe( 'Spalten: Layout', () => {
	const created = [];

	test.afterEach( async ( { requestUtils } ) => {
		for ( const id of created.splice( 0 ) ) {
			await requestUtils.rest( {
				method: 'DELETE',
				path: `/wp/v2/pages/${ id }`,
				params: { force: true },
			} );
		}
	} );

	test( 'Einstellungen wirken im Frontend', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPage( {
			title: 'Spalten Layout',
			status: 'publish',
			content: [
				columns(
					'c0100001',
					{
						contentWidth: { desktop: '600px' },
						stylePaddingInline: { mobile: '30px' },
						styleBackgroundColor: '#eeeeee',
						rowGap: { mobile: '40px' },
					},
					'full',
					column(
						'c0100002',
						{
							minHeight: { desktop: '300px' },
							paddingTop: { desktop: '10px' },
							padding: { desktop: '20px' },
							lastToEnd: 'auto',
							styleBorderRadiusTopLeft: '12px',
							cf65BorderAnimation: { type: 'light' },
						},
						text( 'c0100003', 'Oben' ) + text( 'c0100004', 'Unten' )
					) +
						column(
							'c0100005',
							{
								contentWidth: { desktop: '100px' },
								contentPosition: 'auto 0',
							},
							text( 'c0100006', 'Rechts' )
						)
				),
				columns(
					'c0100007',
					{},
					'',
					column(
						'c0100008',
						{
							innerDirection: 'row',
							justifyContent: { desktop: 'space-between' },
							innerGap: { desktop: '16px' },
						},
						text( 'c0100009', 'A' ) + text( 'c0100010', 'B' )
					)
				),
			].join( '\n\n' ),
		} );
		created.push( id );
		await page.setViewportSize( { width: 1400, height: 900 } );
		await page.goto( `/?page_id=${ id }` );

		// Hintergrund breit, Spalten zusammen 600 px und in der Mitte.
		const outer = await box( page, '.cf65-c0100001' );
		const first = await box( page, '.cf65-c0100002' );
		const second = await box( page, '.cf65-c0100005' );
		expect( outer.width ).toBeGreaterThan( 1200 );
		expect( Math.abs( second.right - first.left - 600 ) ).toBeLessThan( 2 );
		expect(
			Math.abs( first.left - outer.left - ( outer.right - second.right ) )
		).toBeLessThan( 2 );

		// Eigene Seite vor gemeinsamem Wert; Radius nur an einer Ecke.
		const left = page.locator( '.cf65-c0100002' );
		await expect( left ).toHaveCSS( 'padding', '10px 20px 20px' );
		await expect( left ).toHaveCSS( 'border-radius', '12px 0px 0px' );

		// Letzter Block unten, trotz angehängter Ebene der Rahmen-Animation.
		await expect( left.locator( '.cf65-border-anim' ) ).toHaveCount( 1 );
		const last = await box( page, '.cf65-c0100004' );
		expect( first.bottom - last.bottom ).toBeLessThan( 60 );
		const top = await box( page, '.cf65-c0100003' );
		expect( last.top - top.bottom ).toBeGreaterThan( 100 );

		// Inhaltsbreite in der Spalte, rechts anliegend.
		const narrow = await box( page, '.cf65-c0100006' );
		expect( Math.round( narrow.width ) ).toBe( 100 );
		expect( Math.abs( narrow.right - second.right ) ).toBeLessThan( 2 );

		// Nebeneinander, aussen anliegend.
		const row = await box( page, '.cf65-c0100008' );
		const a = await box( page, '.cf65-c0100009' );
		const b = await box( page, '.cf65-c0100010' );
		expect( Math.abs( a.top - b.top ) ).toBeLessThan( 2 );
		expect( Math.abs( a.left - row.left ) ).toBeLessThan( 2 );
		expect( Math.abs( b.right - row.right ) ).toBeLessThan( 2 );

		// Mobil: Innenabstand als Untergrenze, Zeilenabstand.
		await page.setViewportSize( { width: 390, height: 900 } );
		await expect( page.locator( '.cf65-c0100001' ) ).toHaveCSS(
			'padding-left',
			'30px'
		);
		const upper = await box( page, '.cf65-c0100002' );
		const lower = await box( page, '.cf65-c0100005' );
		expect( Math.round( lower.top - upper.bottom ) ).toBe( 40 );
	} );

	test( 'Seitenleiste: Seiten einzeln und gemeinsam', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'cf65/columns',
			innerBlocks: [ { name: 'cf65/column' }, { name: 'cf65/column' } ],
		} );
		await editor.openDocumentSettingsSidebar();
		await page.evaluate( () => {
			const { select, dispatch } = window.wp.data;
			const [ block ] = select( 'core/block-editor' ).getBlocks();
			dispatch( 'core/block-editor' ).selectBlock(
				block.innerBlocks[ 0 ].clientId
			);
		} );
		const attributes = () =>
			page.evaluate(
				() =>
					window.wp.data
						.select( 'core/block-editor' )
						.getSelectedBlock().attributes
			);
		const sidebar = page.locator( '.cf65-inspector-tabs' );
		const padding = sidebar.getByRole( 'group', { name: 'Innenabstand' } );
		await padding
			.getByRole( 'spinbutton', { name: 'Innenabstand' } )
			.fill( '20' );
		await padding
			.getByRole( 'button', { name: 'Seiten einzeln einstellen' } )
			.click();
		const top = padding.getByRole( 'spinbutton', {
			name: 'Innenabstand, oben',
		} );
		await expect( top ).toHaveAttribute( 'placeholder', '20' );
		await top.fill( '5' );
		expect( await attributes() ).toMatchObject( {
			padding: { desktop: '20px' },
			paddingTop: { desktop: '5px' },
		} );
		await padding
			.getByRole( 'button', { name: /^Gemeinsam einstellen/ } )
			.click();
		expect( ( await attributes() ).paddingTop ).toBeUndefined();

		// Wechsel der Anordnung: waagrecht bleibt waagrecht.
		await sidebar
			.getByRole( 'button', { name: 'Inhalt der Spalte' } )
			.click();
		await sidebar
			.getByRole( 'group', { name: 'Blöcke waagrecht' } )
			.getByRole( 'button', { name: 'Rechts' } )
			.click();
		expect( ( await attributes() ).alignItems ).toEqual( {
			desktop: 'flex-end',
		} );
		await sidebar.getByRole( 'button', { name: 'Nebeneinander' } ).click();
		const row = await attributes();
		expect( row.justifyContent ).toEqual( { desktop: 'flex-end' } );
		expect( row.alignItems ).toBeUndefined();
	} );
} );
