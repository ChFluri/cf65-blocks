/**
 * Spalten: Spalten pro Zeile, Umbruch, Hintergrund bei Hover und
 * Rahmenbreite pro Seite.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const column = ( id, attributes = {}, inner = '' ) =>
	`<!-- wp:cf65/column ${ JSON.stringify( {
		uniqueId: id,
		...attributes,
	} ) } -->\n<div class="wp-block-cf65-column cf65-column cf65-${ id }">${ inner }</div>\n<!-- /wp:cf65/column -->`;

const columns = ( id, attributes, ...inner ) =>
	`<!-- wp:cf65/columns ${ JSON.stringify( {
		uniqueId: id,
		...attributes,
	} ) } -->\n<div class="wp-block-cf65-columns cf65-columns cf65-${ id }">${ inner.join(
		''
	) }</div>\n<!-- /wp:cf65/columns -->`;

test.describe( 'Spalten: Umbruch, Hover und Rahmen', () => {
	test( 'wirken im Frontend', async ( { page, requestUtils } ) => {
		const { id } = await requestUtils.createPage( {
			title: 'Spalten Umbruch',
			status: 'publish',
			content: [
				columns(
					'w0500001',
					{
						gap: { desktop: '30px', mobile: '10px' },
						minHeight: { desktop: '100px' },
						perRow: { tablet: '2', mobile: '3' },
					},
					// Verschachtelt: erbt die Aufteilung nicht.
					column(
						'w0500002',
						{ width: { desktop: '40%' } },
						columns(
							'w0500003',
							{},
							column( 'w0500004' ),
							column( 'w0500005' ),
							column( 'w0500006' )
						)
					),
					column( 'w0500007' ),
					column( 'w0500008' )
				),
				columns(
					'w0500009',
					{
						wrap: { desktop: 'wrap', mobile: 'nowrap' },
						gap: { desktop: '0' },
					},
					column( 'w0500010', {
						width: { desktop: '70%' },
						padding: { desktop: '20px' },
						backgroundColor: '#ff0000',
						backgroundColorHover: '#0000ff',
						styleBorderStyle: 'solid',
						styleBorderWidthRight: { desktop: '4px', mobile: '0' },
						styleBorderWidthBottom: { mobile: '2px' },
					} ),
					column( 'w0500011', {
						width: { desktop: '50%' },
						styleBorderStyle: 'solid',
						styleBorderWidth: '1px',
						styleBorderWidthTop: { desktop: '5px' },
					} )
				),
			].join( '\n\n' ),
		} );
		try {
			const box = ( name ) => page.locator( `.cf65-${ name }` );
			const rects = ( ...names ) =>
				Promise.all(
					names.map( ( name ) => box( name ).boundingBox() )
				);
			await page.setViewportSize( { width: 1280, height: 900 } );
			await page.goto( `/?page_id=${ id }` );

			// Desktop: eine Zeile, eigene Breite.
			let [ all, a, b, c ] = await rects(
				'w0500001',
				'w0500002',
				'w0500007',
				'w0500008'
			);
			expect( a.y ).toBe( c.y );
			expect( a.width ).toBeCloseTo( all.width * 0.4, 0 );
			const [ n1, n3 ] = await rects( 'w0500004', 'w0500006' );
			expect( n1.y ).toBe( n3.y );

			// Umbruch mit eigenen Breiten.
			let [ x, y ] = await rects( 'w0500010', 'w0500011' );
			expect( y.y ).toBeGreaterThan( x.y );
			await expect( box( 'w0500010' ) ).toHaveCSS(
				'border-width',
				'0px 4px 0px 0px'
			);
			await expect( box( 'w0500011' ) ).toHaveCSS(
				'border-width',
				'5px 1px 1px'
			);
			await box( 'w0500010' ).hover();
			await expect( box( 'w0500010' ) ).toHaveCSS(
				'background-color',
				'rgb(0, 0, 255)'
			);

			// Tablet: zwei pro Zeile, Abstand eingerechnet.
			await page.setViewportSize( { width: 900, height: 900 } );
			[ all, a, b, c ] = await rects(
				'w0500001',
				'w0500002',
				'w0500007',
				'w0500008'
			);
			expect( a.width ).toBeCloseTo( ( all.width - 30 ) / 2, 0 );
			expect( b.y ).toBe( a.y );
			expect( c.y ).toBeGreaterThan( a.y );
			expect( c.width ).toBeCloseTo( a.width, 0 );

			// Handy: drei pro Zeile; verschachtelte Spalten stapeln.
			await page.setViewportSize( { width: 400, height: 900 } );
			[ all, a, b, c ] = await rects(
				'w0500001',
				'w0500002',
				'w0500007',
				'w0500008'
			);
			expect( c.y ).toBe( a.y );
			expect( b.width ).toBeCloseTo( ( all.width - 20 ) / 3, 0 );
			const [ m1, m2 ] = await rects( 'w0500004', 'w0500005' );
			expect( m2.y ).toBeGreaterThan( m1.y );
			[ x, y ] = await rects( 'w0500010', 'w0500011' );
			expect( x.y ).toBe( y.y );
			await expect( box( 'w0500010' ) ).toHaveCSS(
				'border-width',
				'0px 0px 2px'
			);
		} finally {
			await requestUtils.rest( {
				method: 'DELETE',
				path: `/wp/v2/pages/${ id }`,
				params: { force: true },
			} );
		}
	} );

	test( 'im Editor einstellen', async ( { admin, editor, page } ) => {
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'cf65/columns',
			innerBlocks: [
				{ name: 'cf65/column' },
				{ name: 'cf65/column' },
				{ name: 'cf65/column' },
			],
		} );
		await editor.openDocumentSettingsSidebar();
		const sidebar = page.getByRole( 'region', { name: 'Editor settings' } );
		await sidebar
			.getByRole( 'combobox', { name: 'Spalten pro Zeile' } )
			.selectOption( '2' );
		await expect( editor.canvas.locator( '.cf65-columns' ) ).toHaveCSS(
			'flex-wrap',
			'wrap'
		);

		await sidebar.getByRole( 'tab', { name: 'Style' } ).click();
		await sidebar
			.getByRole( 'button', { name: 'Rahmen & Schatten' } )
			.click();
		const width = sidebar.getByRole( 'group', { name: 'Rahmenbreite' } );
		await width
			.getByRole( 'button', { name: 'Seiten einzeln einstellen' } )
			.click();
		await width
			.getByRole( 'spinbutton', { name: 'Rahmenbreite, unten' } )
			.fill( '3' );
		const [ block ] = await editor.getBlocks();
		expect( block.attributes ).toMatchObject( {
			perRow: { desktop: '2' },
			styleBorderStyle: 'solid',
			styleBorderWidthBottom: { desktop: '3px' },
		} );
		await expect( editor.canvas.locator( '.cf65-columns' ) ).toHaveCSS(
			'border-width',
			'0px 0px 3px'
		);
	} );

	test( 'Abstand zählt in die Breiten, Verlauf lässt das Bild durch', async ( {
		page,
		requestUtils,
	} ) => {
		const half = { width: { desktop: '50%', mobile: '50%' } };
		const { id } = await requestUtils.createPage( {
			title: 'Spalten Abstand',
			status: 'publish',
			content: [
				columns(
					'w0600001',
					{
						gap: { desktop: '40px' },
						wrap: { desktop: 'wrap' },
						gapMode: 'include',
					},
					column( 'w0600002', half ),
					column( 'w0600003', {
						...half,
						paddingLeft: { desktop: '30px' },
					} ),
					column( 'w0600004', half )
				),
				columns(
					'w0600005',
					{
						styleBackgroundColor: '#00ff00',
						styleOverlayColor: '#ff0000',
						styleOverlayColor2: 'transparent',
					},
					column( 'w0600006' )
				),
			].join( '\n\n' ),
		} );
		try {
			const rects = () =>
				Promise.all(
					[ 1, 2, 3, 4 ].map( ( n ) =>
						page.locator( `.cf65-w060000${ n }` ).boundingBox()
					)
				);
			for ( const width of [ 1280, 390 ] ) {
				await page.setViewportSize( { width, height: 800 } );
				await page.goto( `/?page_id=${ id }` );
				const [ box, a, b, c ] = await rects();
				expect( b.y ).toBeCloseTo( a.y, 0 );
				expect( b.width ).toBeCloseTo( a.width, 0 );
				expect( b.x + b.width ).toBeCloseTo( box.x + box.width, 0 );
				expect( b.x - a.x - a.width ).toBeCloseTo( 40, 0 );
				// Allein in der Zeile: höchstens die eingestellte Breite.
				expect( c.width ).toBeCloseTo( box.width / 2, 0 );
				expect( c.x ).toBeCloseTo( a.x, 0 );
				expect( c.y ).toBeGreaterThan( a.y );
			}
			const layer = await page
				.locator( '.cf65-w0600005' )
				.evaluate( ( node ) => {
					const style =
						node.ownerDocument.defaultView.getComputedStyle(
							node,
							'::before'
						);
					return [ style.backgroundColor, style.backgroundImage ];
				} );
			expect( layer[ 0 ] ).toBe( 'rgba(0, 0, 0, 0)' );
			expect( layer[ 1 ] ).toContain( 'linear-gradient' );
		} finally {
			await requestUtils.rest( {
				path: `/wp/v2/pages/${ id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
	} );
} );
