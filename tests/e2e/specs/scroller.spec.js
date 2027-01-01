/**
 * Horizontal Scroller: Masse, Scrollbalken, Pfeile und Ziehen mit der Maus.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const item = ( id, html ) =>
	`<!-- wp:cf65/text ${ JSON.stringify( {
		uniqueId: id,
		content: html,
	} ) } -->\n<p class="wp-block-cf65-text cf65-block cf65-text cf65-${ id }">${ html }</p>\n<!-- /wp:cf65/text -->`;

const scroller = ( id, attributes ) =>
	`<!-- wp:cf65/horizontal-scroller ${ JSON.stringify( {
		uniqueId: id,
		itemWidth: { desktop: '300px' },
		gap: { desktop: '20px' },
		...attributes,
	} ) } -->\n<div class="wp-block-cf65-horizontal-scroller cf65-block cf65-scroller cf65-${ id }"><div class="cf65-scroller__track">${ [
		1, 2, 3, 4, 5, 6,
	]
		.map( ( n ) =>
			item(
				`${ id.slice( 0, 6 ) }i${ n }`,
				`<a href="#ziel-${ n }">Element ${ n }</a>`
			)
		)
		.join( '\n\n' ) }</div></div>\n<!-- /wp:cf65/horizontal-scroller -->`;

test.describe( 'Horizontal Scroller: Einstellungen', () => {
	let id;
	const open = async ( page, requestUtils, content ) => {
		( { id } = await requestUtils.createPage( {
			title: 'Scroller-Stile',
			status: 'publish',
			content,
		} ) );
		await page.setViewportSize( { width: 1280, height: 900 } );
		await page.goto( `/?page_id=${ id }` );
	};
	const parts = ( page, name ) => {
		const root = page.locator( `.cf65-${ name }` );
		return {
			root,
			track: root.locator( '.cf65-scroller__track' ),
			next: root.getByRole( 'button', { name: 'Weiter scrollen' } ),
		};
	};
	const left = ( track ) =>
		track.evaluate( ( element ) => Math.round( element.scrollLeft ) );

	test.afterEach( async ( { requestUtils } ) => {
		await requestUtils.rest( {
			method: 'DELETE',
			path: `/wp/v2/pages/${ id }`,
			params: { force: true },
		} );
	} );

	test( 'Masse, Scrollbalken und Pfeile im Frontend', async ( {
		page,
		requestUtils,
	} ) => {
		await open(
			page,
			requestUtils,
			[
				scroller( 'x0600001', {
					trackHeight: { desktop: '200px' },
					alignItems: { desktop: 'center' },
					startOffset: { desktop: '40px' },
					scrollbarColor: '#ff0000',
					scrollbarTrackColor: '#00ff00',
				} ),
				scroller( 'x0600002', {
					showArrows: true,
					arrowPosition: 'sides',
					arrowStep: 'item',
					arrowSize: { desktop: '60px' },
					arrowRadius: '8px',
					arrowBackgroundHover: '#0000ff',
					arrowBorderWidth: { desktop: '3px' },
					scrollbarSize: '6px',
				} ),
				scroller( 'x0600003', {
					showArrows: true,
					arrowPosition: 'top',
					arrowAlign: { desktop: 'center' },
				} ),
			].join( '\n\n' )
		);
		const box = ( locator ) => locator.boundingBox();

		const first = parts( page, 'x0600001' );
		const track = await box( first.track );
		const link = await box( first.track.locator( '> *' ).first() );
		expect( track.height ).toBe( 200 );
		expect( link.x - track.x ).toBe( 40 );
		expect( link.y - track.y ).toBeGreaterThan( 50 );
		await expect( first.track ).toHaveCSS(
			'scrollbar-color',
			'rgb(255, 0, 0) rgb(0, 255, 0)'
		);
		await expect( first.track ).not.toHaveAttribute(
			'data-wp-on--pointerdown'
		);

		const sides = parts( page, 'x0600002' );
		const arrow = await box( sides.next );
		const area = await box( sides.track );
		expect( arrow.width ).toBe( 60 );
		expect( arrow.y ).toBeLessThan( area.y + area.height );
		expect( arrow.x ).toBeGreaterThan( area.x + area.width - 90 );
		await expect( sides.next ).toHaveCSS( 'border-radius', '8px' );
		await expect( sides.next ).toHaveCSS( 'border-top-width', '3px' );
		await sides.next.hover();
		await expect( sides.next ).toHaveCSS(
			'background-color',
			'rgb(0, 0, 255)'
		);
		await sides.next.click();
		await expect.poll( () => left( sides.track ) ).toBe( 320 );
		// Scrollbalken: `auto`, damit Höhe und Rundung gelten.
		await expect( sides.track ).toHaveCSS( 'scrollbar-color', 'auto' );

		const top = parts( page, 'x0600003' );
		expect( ( await box( top.next ) ).y ).toBeLessThan(
			( await box( top.track ) ).y
		);
	} );

	test( 'mit der Maus ziehen, Links bleiben anklickbar', async ( {
		page,
		requestUtils,
	} ) => {
		await open(
			page,
			requestUtils,
			scroller( 'x0600004', { dragScroll: true, snapType: 'mandatory' } )
		);
		const { track } = parts( page, 'x0600004' );
		await expect( track ).toHaveCSS( 'cursor', 'grab' );
		const link = track.getByRole( 'link', { name: 'Element 2' } );
		const box = await link.boundingBox();
		const [ x, y ] = [ box.x + 10, box.y + box.height / 2 ];

		// Beginnt auf einem Link: zieht, öffnet ihn aber nicht.
		await page.mouse.move( x, y );
		await page.mouse.down();
		await page.mouse.move( x - 100, y, { steps: 5 } );
		await page.mouse.move( x - 250, y, { steps: 5 } );
		await expect( track ).toHaveClass( /is-dragging/ );
		expect( await left( track ) ).toBe( 250 );
		await page.mouse.up();
		await expect( track ).not.toHaveClass( /is-dragging/ );
		await expect.poll( () => left( track ) ).toBe( 320 );
		expect( page.url() ).not.toContain( '#ziel' );

		await link.click();
		await expect( page ).toHaveURL( /#ziel-2$/ );
	} );
} );

test( 'Horizontal Scroller im Editor: Pfeile in der Vorschau', async ( {
	admin,
	editor,
	page,
} ) => {
	await admin.createNewPost();
	await editor.insertBlock( {
		name: 'cf65/horizontal-scroller',
		innerBlocks: [ { name: 'cf65/text', attributes: { content: 'Eins' } } ],
	} );
	await editor.selectBlocks(
		editor.canvas.locator( '[data-type="cf65/horizontal-scroller"]' )
	);
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.getByRole( 'region', { name: 'Editor settings' } );
	const openPanel = async ( name ) => {
		const panel = sidebar.getByRole( 'button', { name, exact: true } );
		if ( ( await panel.getAttribute( 'aria-expanded' ) ) !== 'true' ) {
			await panel.click();
		}
	};
	const arrows = editor.canvas.locator( '.cf65-scroller__arrow' );
	await expect( arrows ).toHaveCount( 0 );
	await openPanel( 'Bedienung & Pfeile' );
	await sidebar
		.getByRole( 'checkbox', { name: 'Pfeile', exact: true } )
		.check();
	await sidebar.getByLabel( 'Lage der Pfeile' ).selectOption( 'sides' );
	await expect( arrows ).toHaveCount( 2 );
	await expect(
		editor.canvas.locator( '.cf65-scroller.has-arrows-sides' )
	).toHaveCount( 1 );

	await sidebar.getByRole( 'tab', { name: 'Style' } ).click();
	await openPanel( 'Scrollbalken' );
	await sidebar
		.getByRole( 'spinbutton', { name: 'Höhe des Balkens' } )
		.fill( '6' );
	const [ block ] = await editor.getBlocks();
	expect( block.attributes ).toMatchObject( {
		showArrows: true,
		arrowPosition: 'sides',
		scrollbarSize: '6px',
	} );
	// Gespeichert wird unverändertes Markup.
	expect( await editor.getEditedPostContent() ).not.toContain( 'has-arrows' );
} );
