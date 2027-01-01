/**
 * Karte: Lage des Bildes, Link über die ganze Karte, Ausrichtung, Hover.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

// 40 × 20 Pixel, ohne Mediathek.
const PICTURE = '/wp-includes/images/w-logo-blue.png';

const card = ( id, attributes, { classes = '', link = '', image = {} } = {} ) =>
	`<!-- wp:cf65/card ${ JSON.stringify( {
		uniqueId: id,
		...attributes,
	} ) } -->\n<div class="wp-block-cf65-card cf65-block cf65-card cf65-${ id }${ classes }">${ link }<!-- wp:cf65/image ${ JSON.stringify(
		{ uniqueId: `${ id.slice( 0, 6 ) }im`, url: PICTURE, ...image }
	) } -->\n<figure class="wp-block-cf65-image cf65-block cf65-image cf65-${ id.slice(
		0,
		6
	) }im"><img src="${ PICTURE }" alt=""/></figure>\n<!-- /wp:cf65/image -->\n\n<!-- wp:paragraph {"className":"inhalt"} -->\n<p class="inhalt">Inhalt mit <a href="#innen">Link</a></p>\n<!-- /wp:paragraph -->\n\n<!-- wp:paragraph {"className":"ende"} -->\n<p class="ende">Ende</p>\n<!-- /wp:paragraph --></div>\n<!-- /wp:cf65/card -->`;

test.describe( 'Karte: Einstellungen', () => {
	let id;
	const open = async ( page, requestUtils, blocks ) => {
		( { id } = await requestUtils.createPage( {
			title: 'Karten-Stile',
			status: 'publish',
			content: blocks.join( '\n\n' ),
		} ) );
		await page.setViewportSize( { width: 1280, height: 900 } );
		await page.goto( `/?page_id=${ id }` );
	};
	const boxes = async ( page, name ) => {
		const root = page.locator( `.cf65-${ name }` );
		const box = ( selector ) => root.locator( selector ).boundingBox();
		return {
			card: await root.boundingBox(),
			image: await box( '.cf65-image img' ),
			text: await box( '.inhalt' ),
			end: await box( '.ende' ),
		};
	};

	test.afterEach( async ( { requestUtils } ) => {
		await requestUtils.rest( {
			method: 'DELETE',
			path: `/wp/v2/pages/${ id }`,
			params: { force: true },
		} );
	} );

	test( 'Lage des Bildes', async ( { page, requestUtils } ) => {
		const padding = {
			stylePaddingBlock: { desktop: '20px' },
			stylePaddingInline: { desktop: '40px' },
		};
		const height = { imageHeight: { desktop: '120px' } };
		await open( page, requestUtils, [
			card(
				'q0800001',
				{ ...padding, mediaPosition: 'top' },
				{ classes: ' has-media has-media-top', image: height }
			),
			card(
				'q0800002',
				{
					...padding,
					mediaPosition: 'bottom',
					minHeight: { desktop: '500px' },
				},
				{ classes: ' has-media has-media-bottom', image: height }
			),
			card(
				'q0800003',
				{
					...padding,
					mediaPosition: 'left',
					mediaWidth: { desktop: '200px' },
					minHeight: { desktop: '300px' },
					verticalAlign: { desktop: 'center' },
				},
				{ classes: ' has-media has-media-left' }
			),
			card(
				'q0800004',
				{
					...padding,
					mediaPosition: 'right',
					mediaWidth: { desktop: '200px' },
					mediaStack: false,
				},
				{ classes: ' has-media has-media-right is-media-fixed' }
			),
			card(
				'q0800005',
				{
					...padding,
					mediaPosition: 'cover',
					minHeight: { desktop: '240px' },
					lastToEnd: 'auto',
				},
				{ classes: ' has-media has-media-cover', image: height }
			),
		] );

		const top = await boxes( page, 'q0800001' );
		expect( top.image ).toEqual( { ...top.card, height: 120 } );
		expect( top.text.x - top.card.x ).toBe( 40 );
		expect( top.text.y ).toBeGreaterThan( top.image.y + 120 );

		const bottom = await boxes( page, 'q0800002' );
		expect( bottom.image.width ).toBe( bottom.card.width );
		expect( bottom.image.y + 120 ).toBeCloseTo(
			bottom.card.y + bottom.card.height,
			0
		);

		const left = await boxes( page, 'q0800003' );
		expect( left.image ).toEqual( { ...left.card, width: 200 } );
		expect( left.card.height ).toBe( 300 );
		expect( left.text.x - left.card.x ).toBe( 240 );
		// Senkrecht in der Mitte.
		expect(
			( left.text.y + left.end.y + left.end.height ) / 2 - left.card.y
		).toBeCloseTo( 150, 0 );

		const right = await boxes( page, 'q0800004' );
		expect( right.image.width ).toBe( 200 );
		expect( right.image.height ).toBe( right.card.height );
		expect( right.image.x + 200 ).toBeCloseTo(
			right.card.x + right.card.width,
			0
		);
		expect( right.text.x - right.card.x ).toBe( 40 );

		const cover = await boxes( page, 'q0800005' );
		expect( cover.image ).toEqual( cover.card );
		expect( cover.card.height ).toBe( 240 );
		// Letzter Block unten, bis auf den Innenabstand.
		expect( cover.end.y + cover.end.height ).toBeCloseTo(
			cover.card.y + 240 - 20,
			0
		);

		await page.setViewportSize( { width: 500, height: 900 } );
		const stacked = await boxes( page, 'q0800003' );
		expect( stacked.image.width ).toBe( stacked.card.width );
		expect( stacked.text.y ).toBeGreaterThanOrEqual(
			stacked.image.y + stacked.image.height
		);
		const fixed = await boxes( page, 'q0800004' );
		expect( fixed.image.width ).toBe( 200 );
	} );

	test( 'Link über die ganze Karte und Hover des Bildes', async ( {
		page,
		requestUtils,
	} ) => {
		await open( page, requestUtils, [
			card(
				'q0800006',
				{ linkUrl: '#karte', linkLabel: 'Zur Karte' },
				{
					classes: ' cf65-card--linked',
					link: '<a class="cf65-card__link" href="#karte" aria-label="Zur Karte"></a>',
				}
			),
			card(
				'q0800007',
				{
					mediaHover: true,
					textColorHover: '#ff0000',
				},
				{ classes: ' has-media-hover', image: { zoomHover: '1.2' } }
			),
		] );
		const linked = page.locator( '.cf65-q0800006' );
		await linked.locator( '.ende' ).click( { force: true } );
		await expect( page ).toHaveURL( /#karte$/ );
		await linked.getByRole( 'link', { name: 'Link', exact: true } ).click();
		await expect( page ).toHaveURL( /#innen$/ );

		const hover = page.locator( '.cf65-q0800007' );
		const image = hover.locator( '.cf65-image__frame > img' );
		await expect( image ).toHaveCSS(
			'transform',
			'matrix(1, 0, 0, 1, 0, 0)'
		);
		await hover.locator( '.ende' ).hover();
		await expect( image ).toHaveCSS(
			'transform',
			'matrix(1.2, 0, 0, 1.2, 0, 0)'
		);
		await expect( hover ).toHaveCSS( 'color', 'rgb(255, 0, 0)' );
	} );
} );

test( 'Karte im Editor: Bild am Rand und Link', async ( {
	admin,
	editor,
	page,
} ) => {
	await admin.createNewPost();
	await editor.insertBlock( {
		name: 'cf65/card',
		innerBlocks: [
			{ name: 'cf65/image', attributes: { url: PICTURE } },
			{ name: 'cf65/text', attributes: { content: 'Text' } },
		],
	} );
	const root = editor.canvas.locator( '[data-type="cf65/card"]' );
	await editor.selectBlocks( root );
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.getByRole( 'region', { name: 'Editor settings' } );
	const openPanel = async ( name ) => {
		const panel = sidebar.getByRole( 'button', { name, exact: true } );
		if ( ( await panel.getAttribute( 'aria-expanded' ) ) !== 'true' ) {
			await panel.click();
		}
	};
	await openPanel( 'Bild der Karte' );
	await sidebar.getByLabel( 'Lage des Bildes' ).selectOption( 'top' );
	await expect( root ).toHaveClass( /has-media-top/ );
	const image = await root.locator( '.cf65-image img' ).boundingBox();
	expect( image.width ).toBeCloseTo( ( await root.boundingBox() ).width, 0 );

	await sidebar.getByLabel( 'Lage des Bildes' ).selectOption( 'left' );
	await expect(
		sidebar.getByRole( 'checkbox', { name: 'Auf dem Handy untereinander' } )
	).toBeChecked();
	const content = await editor.getEditedPostContent();
	expect( content ).toContain( 'has-media has-media-left' );
	const [ block ] = await editor.getBlocks();
	expect( block.attributes.mediaPosition ).toBe( 'left' );
} );
