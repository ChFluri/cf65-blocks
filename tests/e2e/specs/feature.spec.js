/**
 * Feature, Feature-Raster und Reihenfolge der Spalten.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const block = ( name, id, attributes, inner ) =>
	`<!-- wp:cf65/${ name } ${ JSON.stringify( {
		uniqueId: id,
		...attributes,
	} ) } -->\n<div class="wp-block-cf65-${ name }${
		attributes.align ? ` align${ attributes.align }` : ''
	} cf65-block cf65-${ name } cf65-${ id }${
		attributes.reversed ? ' is-reversed' : ''
	}">${ inner }</div>\n<!-- /wp:cf65/${ name } -->`;
const text = ( content ) =>
	`<!-- wp:paragraph -->\n<p>${ content }</p>\n<!-- /wp:paragraph -->`;

test.describe( 'Feature und Feature-Raster', () => {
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

	test( 'Anordnung, Reihenfolge, Breite und gleich hohe Zeilen', async ( {
		page,
		requestUtils,
	} ) => {
		const column = ( name, attributes = {} ) =>
			block( 'column', name, attributes, text( name ) );
		( { id } = await requestUtils.createPage( {
			title: 'Feature',
			status: 'publish',
			content: [
				block(
					'feature',
					'f0950001',
					{
						reversed: true,
						perRow: { tablet: '1' },
						rowGap: { tablet: '50px' },
						minHeight: { desktop: '300px' },
					},
					column( 'f0950002' ) +
						column( 'f0950003', { order: { mobile: '-1' } } )
				),
				block(
					'feature-grid',
					'f0950004',
					{
						align: 'full',
						columns: { desktop: '2' },
						contentWidth: { desktop: '500px' },
						equalRows: '1fr',
					},
					column( 'f0950005', { minHeight: { desktop: '200px' } } ) +
						column( 'f0950006' ) +
						column( 'f0950007' )
				),
			].join( '\n\n' ),
		} ) );
		const box = ( name ) =>
			page.locator( `.cf65-${ name }` ).evaluate( ( element ) => {
				const { top, bottom, left, right, height } =
					element.getBoundingClientRect();
				return { top, bottom, left, right, height };
			} );

		await page.setViewportSize( { width: 1400, height: 900 } );
		await page.goto( `/?page_id=${ id }` );
		let [ first, second ] = [
			await box( 'f0950002' ),
			await box( 'f0950003' ),
		];
		expect( first.left ).toBeGreaterThan( second.right );
		expect( ( await box( 'f0950001' ) ).height ).toBeGreaterThanOrEqual(
			300
		);
		const [ a, b, c ] = [
			await box( 'f0950005' ),
			await box( 'f0950006' ),
			await box( 'f0950007' ),
		];
		expect( Math.abs( b.right - a.left - 500 ) ).toBeLessThan( 2 );
		expect( Math.abs( c.height - a.height ) ).toBeLessThan( 1 );

		// Tablet: untereinander, mit eigenem Abstand.
		await page.setViewportSize( { width: 900, height: 900 } );
		[ first, second ] = [
			await box( 'f0950002' ),
			await box( 'f0950003' ),
		];
		expect( Math.abs( second.top - first.bottom - 50 ) ).toBeLessThan( 2 );

		// Handy: zweite Spalte zuerst.
		await page.setViewportSize( { width: 400, height: 900 } );
		[ first, second ] = [
			await box( 'f0950002' ),
			await box( 'f0950003' ),
		];
		expect( second.bottom ).toBeLessThanOrEqual( first.top );
	} );

	test( 'Inhaltsbreite stimmt in jeder Ausrichtung', async ( {
		page,
		requestUtils,
	} ) => {
		const section = ( name, n, align ) =>
			block(
				name,
				`f09600${ n }0`,
				{
					...( align && { align } ),
					contentWidth: { desktop: '400px' },
				},
				block( 'column', `f09600${ n }1`, {}, text( 'A' ) ) +
					block( 'column', `f09600${ n }2`, {}, text( 'B' ) )
			);
		( { id } = await requestUtils.createPage( {
			title: 'Inhaltsbreite',
			status: 'publish',
			content: [
				section( 'feature', 1 ),
				section( 'feature', 2, 'wide' ),
				section( 'feature', 3, 'full' ),
				section( 'columns', 4 ),
				section( 'columns', 5, 'wide' ),
				section( 'columns', 6, 'full' ),
			].join( '\n\n' ),
		} ) );
		await page.goto( `/?page_id=${ id }` );
		for ( const width of [ 1800, 1100 ] ) {
			await page.setViewportSize( { width, height: 900 } );
			for ( const n of [ 1, 2, 3, 4, 5, 6 ] ) {
				const inner = await page.evaluate( ( key ) => {
					const rect = ( i ) =>
						document
							.querySelector( `.cf65-f09600${ key }${ i }` )
							.getBoundingClientRect();
					return rect( 2 ).right - rect( 1 ).left;
				}, n );
				expect(
					Math.abs( inner - 400 ),
					`Abschnitt ${ n } bei ${ width } px: ${ inner }`
				).toBeLessThan( 2 );
			}
		}
	} );

	test( 'Editor: Reihenfolge der Spalte einstellen', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'cf65/feature',
			innerBlocks: [ { name: 'cf65/column' }, { name: 'cf65/column' } ],
		} );
		await editor.openDocumentSettingsSidebar();
		await page.evaluate( () => {
			const { data } = window.wp;
			const store = data.select( 'core/block-editor' );
			const [ feature ] = store.getBlocks();
			data.dispatch( 'core/block-editor' ).selectBlock(
				feature.innerBlocks[ 1 ].clientId
			);
		} );
		await page
			.getByRole( 'combobox', { name: /^Reihenfolge/ } )
			.selectOption( { label: 'Zuerst' } );
		await expect
			.poll( () =>
				page.evaluate( () => {
					const [ feature ] = window.wp.data
						.select( 'core/block-editor' )
						.getBlocks();
					return feature.innerBlocks[ 1 ].attributes.order;
				} )
			)
			.toEqual( { desktop: '-1' } );
	} );
} );
