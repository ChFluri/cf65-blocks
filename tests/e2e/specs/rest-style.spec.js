/**
 * Stile von Trenner, Trennlinie, Fortschritt, Hinweis und Zeitleiste: im
 * Editor gesetzt, im Frontend geprüft.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

let pageId;
test.afterEach( async ( { requestUtils } ) => {
	if ( pageId ) {
		await requestUtils.rest( {
			method: 'DELETE',
			path: `/wp/v2/pages/${ pageId }`,
			params: { force: true },
		} );
		pageId = undefined;
	}
} );

test( 'Trenner, Fortschritt, Hinweis und Zeitleiste: Stile im Frontend', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	await admin.createNewPost();
	const heading = { name: 'cf65/heading', attributes: { content: 'Titel' } };
	for ( const block of [
		{
			name: 'cf65/separator',
			attributes: { shapeWidth: { desktop: '200%', mobile: '100%' } },
		},
		...[ 'bar', 'dots', 'asterisks' ].map( ( design ) => ( {
			name: 'cf65/divider',
			attributes: { design, thickness: '10px', color: '#ff0000' },
		} ) ),
		{
			name: 'cf65/progress-bar',
			attributes: {
				label: 'PHP',
				animate: false,
				labelSize: { desktop: '30px', mobile: '20px' },
				valueWeight: '300',
				valueColor: '#ff0000',
				fillColor: '#ff0000',
				fillColor2: '#0000ff',
				fillAngle: '45deg',
			},
		},
		{
			name: 'cf65/progress-circle',
			attributes: {
				label: 'CSS',
				animate: false,
				valueSize: { desktop: '40px' },
				valueStyle: 'italic',
				labelTransform: 'uppercase',
			},
		},
		{
			name: 'cf65/notification',
			attributes: {
				dismissible: true,
				verticalAlign: 'center',
				gap: { desktop: '40px' },
				textAlign: { desktop: 'center' },
				closeSize: '30px',
				closeColor: '#ff0000',
			},
			innerBlocks: [ heading ],
		},
		{
			name: 'cf65/timeline',
			attributes: {
				gutter: { desktop: '50px' },
				lineColor: '#ff0000',
				lineColor2: '#0000ff',
				markerSize: '20px',
				markerRadius: '3px',
				markerBorderWidth: '2px',
				markerBorderColor: '#00ff00',
			},
			innerBlocks: [
				{
					name: 'cf65/timeline-item',
					attributes: {
						textAlign: { desktop: 'right' },
						gap: { desktop: '33px' },
					},
					innerBlocks: [ heading ],
				},
			],
		},
	] ) {
		await editor.insertBlock( block );
	}
	const { id } = await requestUtils.createPage( {
		title: 'Stile',
		status: 'publish',
		content: await editor.getEditedPostContent(),
	} );
	pageId = id;
	await page.goto( `/?page_id=${ id }` );

	const size = ( locator ) => locator.boundingBox();
	const shape = page.locator( '.cf65-separator' );
	const wide = await size( shape.locator( 'svg' ) );
	const outer = await size( shape );
	expect( wide.width ).toBeCloseTo( outer.width * 2, 0 );
	expect( wide.x ).toBeCloseTo( outer.x - outer.width / 2, 0 );

	for ( const design of [ 'bar', 'dots', 'asterisks' ] ) {
		const divider = page.locator( `.cf65-divider.is-design-${ design }` );
		await expect( divider ).toHaveCSS( 'height', '10px' );
		await expect( divider ).toHaveCSS( 'border-top-width', '0px' );
	}
	await expect( page.locator( '.is-design-bar' ) ).toHaveCSS(
		'background-color',
		'rgb(255, 0, 0)'
	);
	await expect( page.locator( '.is-design-dots' ) ).toHaveCSS(
		'background-image',
		/^(radial-gradient\(.*255, 0, 0.*){3}$/
	);
	await expect( page.locator( '.is-design-asterisks' ) ).toHaveCSS(
		'color',
		'rgb(255, 0, 0)'
	);

	const label = page.locator( '.cf65-progress-bar__label' );
	const value = page.locator( '.cf65-progress-bar__value' );
	await expect( label ).toHaveCSS( 'font-size', '30px' );
	await expect( value ).toHaveCSS( 'font-weight', '300' );
	await expect( value ).toHaveCSS( 'color', 'rgb(255, 0, 0)' );
	await expect( page.locator( '.cf65-progress-bar__fill' ) ).toHaveCSS(
		'background-image',
		'linear-gradient(45deg, rgb(255, 0, 0), rgb(0, 0, 255))'
	);
	const number = page.locator( '.cf65-progress-circle__value' );
	await expect( number ).toHaveCSS( 'font-size', '40px' );
	await expect( number ).toHaveCSS( 'font-style', 'italic' );
	await expect( page.locator( '.cf65-progress-circle__label' ) ).toHaveCSS(
		'text-transform',
		'uppercase'
	);

	const note = page.locator( '.cf65-notification' );
	await expect( note ).toHaveCSS( 'align-items', 'center' );
	await expect( note ).toHaveCSS( 'column-gap', '40px' );
	await expect( note ).toHaveCSS( 'text-align', 'center' );
	const close = note.locator( '.cf65-notification__close' );
	await expect( close ).toHaveCSS( 'color', 'rgb(255, 0, 0)' );
	expect( ( await size( close.locator( 'svg' ) ) ).width ).toBeCloseTo(
		30,
		0
	);

	const item = page.locator( '.cf65-timeline-item' );
	await expect( item ).toHaveCSS( 'margin-left', '70px' );
	await expect( item ).toHaveCSS( 'text-align', 'right' );
	await expect( item ).toHaveCSS( 'row-gap', '33px' );
	const pseudo = ( locator, properties ) =>
		locator.evaluate( ( element, names ) => {
			const style = element.ownerDocument.defaultView.getComputedStyle(
				element,
				'::before'
			);
			return names.map( ( name ) => style.getPropertyValue( name ) );
		}, properties );
	expect(
		await pseudo( item, [
			'border-top-width',
			'border-top-color',
			'border-top-left-radius',
		] )
	).toEqual( [ '2px', 'rgb(0, 255, 0)', '3px' ] );
	expect(
		await pseudo( page.locator( '.cf65-timeline' ), [ 'background-image' ] )
	).toEqual( [ 'linear-gradient(rgb(255, 0, 0), rgb(0, 0, 255))' ] );

	await page.setViewportSize( { width: 400, height: 800 } );
	await expect( label ).toHaveCSS( 'font-size', '20px' );
	expect( ( await size( shape.locator( 'svg' ) ) ).width ).toBeCloseTo(
		( await size( shape ) ).width,
		0
	);
} );
