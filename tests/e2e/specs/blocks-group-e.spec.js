/**
 * Blöcke Welle 1, Gruppe E: Team-Mitglied, Testimonial, Zeitleiste.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const BASE_URL = process.env.WP_BASE_URL ?? 'http://localhost:8889';

// Bild aus dem WordPress-Kern, damit Fotos ohne Upload echte Masse haben.
const PHOTO = '/wp-admin/images/wordpress-logo.png';

/**
 * Alle Blöcke (inkl. verschachtelter) mit Gültigkeit.
 *
 * @param {import('@playwright/test').Page} page Editor-Seite.
 * @return {Promise<Array<Object>>} Blöcke.
 */
const allBlocks = ( page ) =>
	page.evaluate( () => {
		const flat = ( list ) =>
			list.flatMap( ( block ) => [
				{
					name: block.name,
					isValid: block.isValid,
					uniqueId: block.attributes.uniqueId,
				},
				...flat( block.innerBlocks ),
			] );
		return flat( window.wp.data.select( 'core/block-editor' ).getBlocks() );
	} );

const text = ( content ) => ( {
	name: 'cf65/text',
	attributes: { content },
} );

const photo = { name: 'cf65/image', attributes: { url: PHOTO, alt: '' } };

const item = ( title ) => ( {
	name: 'cf65/timeline-item',
	innerBlocks: [
		{ name: 'cf65/heading', attributes: { content: title, level: 3 } },
	],
} );

/**
 * Seite als Besucher öffnen.
 *
 * @param {import('@playwright/test').Page} page   Editor-Seite.
 * @param {number}                          postId Beitrag.
 * @param {number}                          width  Viewport-Breite.
 * @return {Promise<Object>} { front, close }.
 */
async function visit( page, postId, width ) {
	const visitor = await page
		.context()
		.browser()
		.newContext( {
			baseURL: BASE_URL,
			viewport: { width, height: 900 },
			storageState: { cookies: [], origins: [] },
		} );
	const front = await visitor.newPage();
	await front.goto( `/?p=${ postId }` );
	return { front, close: () => visitor.close() };
}

test.describe( 'Blöcke Gruppe E', () => {
	test( 'alle Blöcke im Frontend, gültig nach dem Neuladen', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'cf65/team-member',
			attributes: { layout: 'side' },
			innerBlocks: [
				photo,
				{
					name: 'cf65/heading',
					attributes: { content: 'Anna Muster', level: 3 },
				},
				text( 'Geschäftsführerin' ),
			],
		} );
		await editor.insertBlock( {
			name: 'cf65/testimonial',
			innerBlocks: [
				{ name: 'cf65/icon', attributes: { icon: 'quote' } },
				text( 'Schnell und zuverlässig.' ),
				photo,
				text( 'Max Muster' ),
				text( 'CEO, Beispiel AG' ),
			],
		} );
		await editor.insertBlock( {
			name: 'cf65/timeline',
			attributes: { layout: 'alternate', markerColor: '#cc0000' },
			innerBlocks: [
				item( 'Gründung' ),
				{
					...item( 'Ausbau' ),
					attributes: { markerColor: '#008800' },
				},
				item( 'Heute' ),
			],
		} );
		await expect
			.poll( async () =>
				( await allBlocks( page ) ).every( ( block ) =>
					/^[a-z0-9]{8}$/.test( block.uniqueId )
				)
			)
			.toBe( true );
		const postId = await editor.publishPost();

		const desktop = await visit( page, postId, 1280 );
		const { front } = desktop;

		// Team-Mitglied: rundes Foto (160px) links neben dem Namen.
		const member = front.locator( '.cf65-team-member' );
		await expect( member ).toHaveClass( /is-layout-side/ );
		const memberImg = member.locator( ':scope > .cf65-image img' );
		await expect( memberImg ).toHaveCSS( 'width', '160px' );
		await expect( memberImg ).toHaveCSS( 'border-radius', '50%' );
		const [ memberPhoto, memberName ] = await Promise.all( [
			memberImg.boundingBox(),
			member.locator( ':scope > .cf65-heading' ).boundingBox(),
		] );
		expect( memberName.x ).toBeGreaterThanOrEqual(
			memberPhoto.x + memberPhoto.width
		);

		// Testimonial: Foto 56px, Name fett rechts daneben, Zitat volle Breite.
		const testimonial = front.locator( '.cf65-testimonial' );
		const avatar = testimonial.locator( ':scope > .cf65-image img' );
		await expect( avatar ).toHaveCSS( 'width', '56px' );
		const texts = testimonial.locator( ':scope > .cf65-text' );
		await expect( texts.nth( 1 ) ).toHaveText( 'Max Muster' );
		await expect( texts.nth( 1 ) ).toHaveCSS( 'font-weight', '600' );
		const [ avatarBox, quoteBox, nameBox, roleBox ] = await Promise.all( [
			avatar.boundingBox(),
			texts.nth( 0 ).boundingBox(),
			texts.nth( 1 ).boundingBox(),
			texts.nth( 2 ).boundingBox(),
		] );
		expect( quoteBox.x ).toBeLessThanOrEqual( avatarBox.x );
		expect( nameBox.x ).toBeGreaterThanOrEqual(
			avatarBox.x + avatarBox.width
		);
		expect( roleBox.x ).toBe( nameBox.x );
		expect( roleBox.y ).toBeGreaterThan( nameBox.y );

		// Zeitleiste: abwechselnd links und rechts der Mittellinie.
		const timeline = front.locator( '.cf65-timeline' );
		await expect( timeline ).toHaveClass( /is-layout-alternate/ );
		const lineBox = await timeline.boundingBox();
		const center = lineBox.x + lineBox.width / 2;
		const items = timeline.locator( ':scope > .cf65-timeline-item' );
		const [ first, second ] = await Promise.all( [
			items.nth( 0 ).boundingBox(),
			items.nth( 1 ).boundingBox(),
		] );
		expect( first.x + first.width ).toBeLessThan( center );
		expect( second.x ).toBeGreaterThan( center );
		const marker = ( index ) =>
			items
				.nth( index )
				.evaluate(
					( el ) =>
						window.getComputedStyle( el, '::before' )
							.backgroundColor
				);
		expect( await marker( 0 ) ).toBe( 'rgb(204, 0, 0)' );
		expect( await marker( 1 ) ).toBe( 'rgb(0, 136, 0)' );
		await desktop.close();

		// Mobil: alle Einträge rechts der Linie, Foto über dem Namen.
		const mobile = await visit( page, postId, 375 );
		const mobileItems = mobile.front.locator( '.cf65-timeline-item' );
		const [ m1, m2 ] = await Promise.all( [
			mobileItems.nth( 0 ).boundingBox(),
			mobileItems.nth( 1 ).boundingBox(),
		] );
		expect( m1.x ).toBe( m2.x );
		const mobileMember = mobile.front.locator( '.cf65-team-member' );
		const [ mPhoto, mName ] = await Promise.all( [
			mobileMember.locator( ':scope > .cf65-image' ).boundingBox(),
			mobileMember.locator( ':scope > .cf65-heading' ).boundingBox(),
		] );
		expect( mName.y ).toBeGreaterThanOrEqual( mPhoto.y + mPhoto.height );
		await mobile.close();

		await admin.editPost( postId );
		await expect
			.poll( async () => ( await allBlocks( page ) ).length )
			.toBeGreaterThan( 12 );
		const blocks = await allBlocks( page );
		expect( blocks.filter( ( block ) => ! block.isValid ) ).toEqual( [] );
	} );

	test( 'neue Blöcke starten mit ihrer Vorlage', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		for ( const name of [
			'cf65/team-member',
			'cf65/testimonial',
			'cf65/timeline',
		] ) {
			await editor.insertBlock( { name } );
		}
		const entry = [
			'cf65/timeline-item',
			[ 'cf65/subtitle', 'cf65/heading', 'cf65/text' ],
		];
		await expect
			.poll( () =>
				page.evaluate( () =>
					window.wp.data
						.select( 'core/block-editor' )
						.getBlocks()
						.map( ( block ) => [
							block.name,
							block.innerBlocks.map( ( inner ) =>
								block.name === 'cf65/timeline'
									? [
											inner.name,
											inner.innerBlocks.map(
												( leaf ) => leaf.name
											),
										]
									: inner.name
							),
						] )
				)
			)
			.toEqual( [
				[
					'cf65/team-member',
					[
						'cf65/image',
						'cf65/heading',
						'cf65/subtitle',
						'cf65/text',
						'cf65/social-buttons',
					],
				],
				[
					'cf65/testimonial',
					[
						'cf65/icon',
						'cf65/text',
						'cf65/image',
						'cf65/text',
						'cf65/text',
					],
				],
				[ 'cf65/timeline', [ entry, entry, entry ] ],
			] );
	} );
} );
