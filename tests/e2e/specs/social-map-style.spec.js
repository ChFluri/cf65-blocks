/**
 * Stile von Social Buttons und Landkarte, im Editor gesetzt und im Frontend
 * geprüft. Die Landkarte wird nicht geladen (keine Verbindung zu OpenStreetMap).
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

test( 'Social Buttons und Landkarte: Stile im Frontend', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	await admin.createNewPost();
	await editor.insertBlock( {
		name: 'cf65/social-buttons',
		attributes: {
			links: [
				{ network: 'facebook', url: 'https://example.com/a' },
				{ network: 'instagram', url: 'https://example.com/b' },
			],
			direction: { desktop: 'column', mobile: 'row' },
			justify: { desktop: 'flex-end' },
			borderWidth: { desktop: '3px' },
			borderColor: '#00ff00',
			borderColorHover: '#ff0000',
			borderRadius: '4px',
			borderRadiusTopLeft: '9px',
			shadow: '0 2px 4px 0 #000000',
			hoverEffect: 'translateY(-4px)',
		},
	} );
	await editor.insertBlock( {
		name: 'cf65/map',
		attributes: {
			lat: 47.3769,
			lng: 8.5417,
			address: 'Hauptstrasse 1',
			addressSize: { desktop: '30px', mobile: '20px' },
			addressTransform: 'uppercase',
			buttonWeight: '700',
			buttonRadius: '3px',
			buttonColor: '#ffffff',
			buttonBackground: '#0000ff',
			buttonBackgroundHover: '#ff0000',
			linkColor: '#00ff00',
			mapFilter: 'grayscale(1)',
		},
	} );
	const { id } = await requestUtils.createPage( {
		title: 'Stile',
		status: 'publish',
		content: await editor.getEditedPostContent(),
	} );
	pageId = id;
	await page.goto( `/?page_id=${ id }` );

	const list = page.locator( '.cf65-social-buttons' );
	const link = list.locator( '.cf65-social-buttons__link' ).first();
	await expect( list ).toHaveCSS( 'flex-direction', 'column' );
	// Lage statt `align-items`: Chromium meldet dafür einen anderen Namen.
	const box = await list.boundingBox();
	const first = await link.boundingBox();
	expect( first.x + first.width ).toBeCloseTo( box.x + box.width, 0 );
	await expect( link ).toHaveCSS( 'border', '3px solid rgb(0, 255, 0)' );
	await expect( link ).toHaveCSS( 'border-radius', '9px 4px 4px' );
	await expect( link ).not.toHaveCSS( 'box-shadow', 'none' );
	await link.hover();
	await expect( link ).toHaveCSS( 'border-color', 'rgb(255, 0, 0)' );
	await expect( link ).toHaveCSS( 'transform', 'matrix(1, 0, 0, 1, 0, -4)' );

	const map = page.locator( '.cf65-map' );
	const address = map.locator( '.cf65-map__address' );
	const button = map.locator( '.cf65-map__load' );
	await expect( address ).toHaveCSS( 'font-size', '30px' );
	await expect( address ).toHaveCSS( 'text-transform', 'uppercase' );
	await expect( button ).toHaveCSS( 'font-weight', '700' );
	await expect( button ).toHaveCSS( 'border-radius', '3px' );
	await expect( button ).toHaveCSS( 'color', 'rgb(255, 255, 255)' );
	await expect( button ).toHaveCSS( 'background-color', 'rgb(0, 0, 255)' );
	await button.hover();
	await expect( button ).toHaveCSS( 'background-color', 'rgb(255, 0, 0)' );
	await expect( map.locator( '.cf65-map__link' ) ).toHaveCSS(
		'color',
		'rgb(0, 255, 0)'
	);
	// Ebene der Kartenbilder, wie Leaflet sie anlegt.
	const filter = await map.evaluate( ( element ) => {
		const pane = element.ownerDocument.createElement( 'div' );
		pane.className = 'leaflet-tile-pane';
		element.append( pane );
		return element.ownerDocument.defaultView.getComputedStyle( pane )
			.filter;
	} );
	expect( filter ).toBe( 'grayscale(1)' );

	await page.setViewportSize( { width: 400, height: 800 } );
	await expect( list ).toHaveCSS( 'flex-direction', 'row' );
	await expect( address ).toHaveCSS( 'font-size', '20px' );
} );
