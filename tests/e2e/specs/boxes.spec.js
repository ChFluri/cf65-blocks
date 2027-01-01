/**
 * Boxen (Call to Action, Icon-Box, Bild-Box, Zahlen-Box, Preis-Box,
 * Team-Mitglied, Testimonial): Link, Mindesthöhe, Ausrichtung, Breite, Hover.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const LINK =
	'<a class="cf65-box__link" href="#ziel" aria-label="Zum Ziel"></a>';
const INNER =
	'<!-- wp:paragraph {"className":"eins"} -->\n<p class="eins">Eins mit <a href="#innen">Link</a></p>\n<!-- /wp:paragraph -->\n\n<!-- wp:paragraph {"className":"zwei"} -->\n<p class="zwei">Zwei</p>\n<!-- /wp:paragraph -->';

const box = ( name, id, attributes = {}, { link, classes = '', inner } = {} ) =>
	`<!-- wp:cf65/${ name } ${ JSON.stringify( {
		uniqueId: id,
		...( link && { linkUrl: '#ziel', linkLabel: 'Zum Ziel' } ),
		...attributes,
	} ) } -->\n<div class="wp-block-cf65-${ name } cf65-block cf65-${ name } cf65-${ id }${ classes }${
		link ? ' cf65-box--linked' : ''
	}">${ link ? LINK : '' }${
		name === 'number-box'
			? '<div class="cf65-number-box__number">250+</div>'
			: ''
	}${ inner ?? INNER }</div>\n<!-- /wp:cf65/${ name } -->`;

const BOXES = [
	'call-to-action',
	'icon-box',
	'image-box',
	'number-box',
	'pricing-box',
	'team-member',
	'testimonial',
];

test.describe( 'Boxen: Einstellungen', () => {
	let id;
	const open = async ( page, requestUtils, blocks ) => {
		( { id } = await requestUtils.createPage( {
			title: 'Boxen',
			status: 'publish',
			content: blocks.join( '\n\n' ),
		} ) );
		await page.setViewportSize( { width: 1280, height: 900 } );
		await page.goto( `/?page_id=${ id }` );
	};
	const rect = ( locator ) =>
		locator.evaluate( ( element ) => {
			const { top, bottom, left, right, width, height } =
				element.getBoundingClientRect();
			return { top, bottom, left, right, width, height };
		} );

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

	test( 'Link über die ganze Box, innere Links bleiben', async ( {
		page,
		requestUtils,
	} ) => {
		await open(
			page,
			requestUtils,
			BOXES.map( ( name, i ) =>
				box( name, `b090000${ i }`, {}, { link: true } )
			)
		);
		for ( const [ i, name ] of BOXES.entries() ) {
			const root = page.locator( `.cf65-b090000${ i }` );
			await root.click( { position: { x: 6, y: 6 } } );
			await expect( page, name ).toHaveURL( /#ziel$/ );
			await root
				.getByRole( 'link', { name: 'Link', exact: true } )
				.click();
			await expect( page, name ).toHaveURL( /#innen$/ );
		}
	} );

	test( 'Ein Link verschiebt den Inhalt nicht', async ( {
		page,
		requestUtils,
	} ) => {
		const icon =
			'<!-- wp:cf65/icon {"uniqueId":"b0910009","icon":"check"} /-->';
		const cases = [
			...BOXES.map( ( name ) => [ name, {} ] ),
			[
				'icon-box',
				{ layout: 'side' },
				' is-layout-side',
				`${ icon }\n\n${ INNER }`,
			],
			[ 'call-to-action', { layout: 'inline' }, ' is-layout-inline' ],
		];
		await open(
			page,
			requestUtils,
			cases.flatMap( ( [ name, attributes, classes, inner ], i ) => [
				box( name, `b091000${ i }`, attributes, { classes, inner } ),
				box( name, `b092000${ i }`, attributes, {
					classes,
					inner,
					link: true,
				} ),
			] )
		);
		for ( const [ i, [ name ] ] of cases.entries() ) {
			const places = [];
			for ( const group of [ 'b091000', 'b092000' ] ) {
				const root = page.locator( `.cf65-${ group }${ i }` );
				const outer = await rect( root );
				const values = [ outer.height ];
				for ( const part of [ '.eins', '.zwei' ] ) {
					const inner = await rect( root.locator( part ) );
					values.push(
						inner.top - outer.top,
						inner.left - outer.left
					);
				}
				places.push( values.map( Math.round ) );
			}
			expect( places[ 1 ], `${ name } ${ i }` ).toEqual( places[ 0 ] );
		}
	} );

	test( 'Mindesthöhe, Lage und Breite des Inhalts', async ( {
		page,
		requestUtils,
	} ) => {
		await open( page, requestUtils, [
			box( 'call-to-action', 'b0930001', {
				minHeight: { desktop: '400px' },
				verticalAlign: { desktop: 'flex-end' },
				contentWidth: { desktop: '300px' },
				contentPosition: '0 auto',
			} ),
			box( 'icon-box', 'b0930002', {
				minHeight: { desktop: '400px' },
				lastToEnd: 'auto',
				alignItems: { desktop: 'flex-end' },
			} ),
			box( 'testimonial', 'b0930003', {
				minHeight: { desktop: '400px' },
				verticalAlign: { desktop: 'flex-end' },
			} ),
			box( 'pricing-box', 'b0930004', {
				textColor: '#112233',
				textColorHover: '#ff0000',
			} ),
		] );
		const gaps = async ( name ) => {
			const root = page.locator( `.cf65-${ name }` );
			const outer = await rect( root );
			const first = await rect( root.locator( '.eins' ) );
			const last = await rect( root.locator( '.zwei' ) );
			const padding = await root.evaluate( ( element ) => {
				const style = window.getComputedStyle( element );
				return [ style.paddingBottom, style.paddingLeft ].map(
					parseFloat
				);
			} );
			return { outer, first, last, padding };
		};
		const cta = await gaps( 'b0930001' );
		expect( cta.outer.height ).toBe( 400 );
		expect( cta.first.width ).toBe( 300 );
		expect( cta.first.left - cta.outer.left ).toBeCloseTo(
			cta.padding[ 1 ],
			0
		);
		expect( cta.outer.bottom - cta.last.bottom ).toBeCloseTo(
			cta.padding[ 0 ],
			0
		);

		const icon = await gaps( 'b0930002' );
		expect( icon.outer.bottom - icon.last.bottom ).toBeCloseTo(
			icon.padding[ 0 ],
			0
		);
		expect( icon.last.top - icon.first.bottom ).toBeGreaterThan( 150 );
		expect( icon.outer.right - icon.last.right ).toBeCloseTo(
			icon.padding[ 1 ],
			0
		);

		const quote = await gaps( 'b0930003' );
		expect( quote.outer.bottom - quote.last.bottom ).toBeCloseTo(
			quote.padding[ 0 ],
			0
		);

		const price = page.locator( '.cf65-b0930004' );
		await expect( price ).toHaveCSS( 'color', 'rgb(17, 34, 51)' );
		await price.hover();
		await expect( price ).toHaveCSS( 'color', 'rgb(255, 0, 0)' );
	} );

	test( 'Bild-Box: Farbschicht als Verlauf', async ( {
		page,
		requestUtils,
	} ) => {
		await open( page, requestUtils, [
			box( 'image-box', 'b0940001', {
				overlayColor: '#000000',
				overlayColor2: '#ff0000',
				overlayAngle: '90deg',
				overlayOpacity: '0.35',
				overlayBlend: 'multiply',
			} ),
			box( 'image-box', 'b0940002' ),
		] );
		const layer = ( name ) =>
			page.locator( `.cf65-${ name }` ).evaluate( ( element ) => {
				const style = window.getComputedStyle( element, '::before' );
				return [
					style.backgroundImage,
					style.opacity,
					style.mixBlendMode,
				];
			} );
		expect( await layer( 'b0940001' ) ).toEqual( [
			'linear-gradient(90deg, rgb(0, 0, 0), rgb(255, 0, 0))',
			'0.35',
			'multiply',
		] );
		expect( await layer( 'b0940002' ) ).toEqual( [
			'none',
			'0.4',
			'normal',
		] );
	} );

	test( 'Editor: Link setzen und speichern', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		for ( const name of BOXES ) {
			await editor.insertBlock( {
				name: `cf65/${ name }`,
				attributes: { linkUrl: '/ziel/', linkLabel: 'Ziel' },
			} );
		}
		const result = await page.evaluate( () => {
			const { blocks, data } = window.wp;
			const content = data.select( 'core/editor' ).getEditedPostContent();
			return {
				links: content.split( 'class="cf65-box__link"' ).length - 1,
				invalid: blocks
					.parse( content )
					.filter( ( { isValid } ) => ! isValid ).length,
			};
		} );
		expect( result ).toEqual( { links: BOXES.length, invalid: 0 } );
		await editor.openDocumentSettingsSidebar();
		await editor.canvas
			.locator( '[data-type="cf65/icon-box"]' )
			.click( { position: { x: 4, y: 4 } } );
		await expect(
			page.getByRole( 'button', { name: 'Link', exact: true } )
		).toBeVisible();
	} );
} );
