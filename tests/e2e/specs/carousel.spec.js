/**
 * Carousel: Überblenden, mehrere Folien, automatischer Wechsel, Lage der
 * Bedienung und Ziehen mit der Maus.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const slide = ( id, n ) =>
	`<!-- wp:cf65/carousel-slide ${ JSON.stringify( {
		uniqueId: id,
	} ) } -->\n<div class="wp-block-cf65-carousel-slide cf65-block cf65-carousel-slide cf65-${ id }"><!-- wp:paragraph -->\n<p><a href="#ziel-${ n }">Folie Nr. ${ n }</a></p>\n<!-- /wp:paragraph --></div>\n<!-- /wp:cf65/carousel-slide -->`;

const carousel = ( id, attributes, count = 4 ) =>
	`<!-- wp:cf65/carousel ${ JSON.stringify( {
		uniqueId: id,
		label: id,
		...attributes,
	} ) } -->\n<div class="wp-block-cf65-carousel cf65-block cf65-carousel cf65-${ id }"><div class="cf65-carousel__track">${ Array.from(
		{ length: count },
		( _, index ) => slide( `${ id.slice( 0, 6 ) }s${ index }`, index + 1 )
	).join( '\n\n' ) }</div></div>\n<!-- /wp:cf65/carousel -->`;

test.describe( 'Carousel: Einstellungen', () => {
	let id;
	const open = async ( page, requestUtils, blocks, motion = 'reduce' ) => {
		( { id } = await requestUtils.createPage( {
			title: 'Carousel-Stile',
			status: 'publish',
			content: blocks.join( '\n\n' ),
		} ) );
		await page.emulateMedia( { reducedMotion: motion } );
		await page.setViewportSize( { width: 1280, height: 900 } );
		await page.goto( `/?page_id=${ id }` );
	};
	const parts = ( page, name ) => {
		const root = page.locator( `.cf65-carousel.cf65-${ name }` );
		return {
			root,
			track: root.locator( '.cf65-carousel__track' ),
			slides: root.locator( '.cf65-carousel-slide' ),
			dots: root.locator( '.cf65-carousel__dot' ),
			prev: root.getByRole( 'button', { name: 'Vorherige Folie' } ),
			next: root.getByRole( 'button', { name: 'Nächste Folie' } ),
		};
	};
	const box = ( locator ) => locator.boundingBox();
	const isCurrent = ( { dots }, index ) =>
		expect( dots.nth( index ) ).toHaveAttribute( 'aria-current', 'true' );

	test.afterEach( async ( { requestUtils } ) => {
		await requestUtils.rest( {
			method: 'DELETE',
			path: `/wp/v2/pages/${ id }`,
			params: { force: true },
		} );
	} );

	test( 'Überblenden: eine Folie sichtbar, endlos, Tastatur', async ( {
		page,
		requestUtils,
	} ) => {
		await open( page, requestUtils, [
			carousel( 'k0700001', { transition: 'fade', loop: true }, 3 ),
		] );
		const fade = parts( page, 'k0700001' );
		await expect( fade.slides.nth( 0 ) ).toBeVisible();
		await expect( fade.slides.nth( 1 ) ).toBeHidden();

		await fade.prev.click();
		await isCurrent( fade, 2 );
		await expect( fade.slides.nth( 2 ) ).toBeVisible();
		await expect( fade.slides.nth( 0 ) ).toBeHidden();
		// Die Folien liegen aufeinander.
		expect( ( await box( fade.slides.nth( 2 ) ) ).x ).toBe(
			( await box( fade.track ) ).x
		);

		await fade.next.click();
		await isCurrent( fade, 0 );
		await fade.track.focus();
		await page.keyboard.press( 'ArrowRight' );
		await expect( fade.slides.nth( 1 ) ).toBeVisible();
	} );

	test( 'Mehrere Folien: Breite, Punkte und Ende pro Gerät', async ( {
		page,
		requestUtils,
	} ) => {
		await open( page, requestUtils, [
			carousel( 'k0700002', {
				slidesToShow: { desktop: '3', mobile: '1' },
				gap: { desktop: '20px' },
			} ),
			carousel( 'k0700003', { slidesToShow: { desktop: '4' } } ),
		] );
		const several = parts( page, 'k0700002' );
		const track = await box( several.track );
		const first = await box( several.slides.nth( 0 ) );
		expect( first.width ).toBeCloseTo( ( track.width - 40 ) / 3, 0 );
		await expect( several.dots.filter( { visible: true } ) ).toHaveCount(
			2
		);
		await several.next.click();
		await isCurrent( several, 1 );
		await expect( several.next ).toHaveAttribute( 'aria-disabled', 'true' );
		await expect( several.slides.nth( 3 ) ).toBeInViewport( {
			ratio: 0.9,
		} );

		// Alles sichtbar: keine Bedienung.
		const all = parts( page, 'k0700003' );
		await expect( all.next ).toBeHidden();

		await page.setViewportSize( { width: 500, height: 900 } );
		await expect( several.dots.filter( { visible: true } ) ).toHaveCount(
			4
		);
		await expect( several.next ).toHaveAttribute(
			'aria-disabled',
			'false'
		);
	} );

	test( 'Automatisch: wechselt, hält bei Maus und Pause an', async ( {
		page,
		requestUtils,
	} ) => {
		await open(
			page,
			requestUtils,
			[
				carousel(
					'k0700004',
					{ autoplay: true, autoplaySpeed: '1' },
					3
				),
			],
			'no-preference'
		);
		const auto = parts( page, 'k0700004' );
		await expect( auto.track ).toHaveAttribute( 'aria-live', 'off' );
		await isCurrent( auto, 1 );
		await isCurrent( auto, 2 );
		// Nach der letzten wieder die erste.
		await isCurrent( auto, 0 );

		// Zeit verstreichen lassen: Genau das Ausbleiben wird geprüft.
		const stays = async () => {
			await page.waitForTimeout( 800 );
			const before = await auto.dots.evaluateAll( ( dots ) =>
				dots.findIndex( ( dot ) => dot.ariaCurrent === 'true' )
			);
			await page.waitForTimeout( 1800 );
			await isCurrent( auto, before );
		};
		await auto.track.hover();
		await stays();

		await auto.root
			.getByRole( 'button', { name: 'Automatischen Wechsel anhalten' } )
			.click();
		await expect( auto.track ).toHaveAttribute( 'aria-live', 'polite' );
		await page.mouse.move( 0, 0 );
		await stays();
		await expect(
			auto.root.getByRole( 'button', {
				name: 'Automatischen Wechsel starten',
			} )
		).toBeVisible();
	} );

	test( 'Automatisch: steht still bei „Bewegung reduzieren“', async ( {
		page,
		requestUtils,
	} ) => {
		await open( page, requestUtils, [
			carousel( 'k0700005', { autoplay: true, autoplaySpeed: '1' } ),
		] );
		const auto = parts( page, 'k0700005' );
		await expect(
			auto.root.getByRole( 'button', {
				name: 'Automatischen Wechsel starten',
			} )
		).toBeVisible();
		await page.waitForTimeout( 1500 );
		await isCurrent( auto, 0 );
	} );

	test( 'Lage und Aussehen der Bedienung', async ( {
		page,
		requestUtils,
	} ) => {
		await open( page, requestUtils, [
			carousel( 'k0700006', {
				arrowPosition: 'sides',
				arrowAlign: { desktop: 'flex-start' },
				arrowOffset: { desktop: '10px' },
				arrowSize: { desktop: '50px' },
				arrowBackgroundHover: '#0000ff',
				arrowOpacity: '0.8',
				minHeight: { desktop: '300px' },
				controlsOverlay: true,
				controlsOffset: { desktop: '20px' },
				dotStyle: 'solid',
				dotSize: '8px',
				dotActiveWidth: '30px',
				dotGap: '10px',
				dotColor: '#ff0000',
				hideArrowsMobile: true,
			} ),
			carousel( 'k0700007', {
				arrowPosition: 'outside',
				controlsAlign: { desktop: 'flex-start' },
			} ),
			carousel( 'k0700008', { arrowPosition: 'top' } ),
			carousel( 'k0700011', {
				controlsOverlay: true,
				minHeight: { desktop: '300px' },
			} ),
		] );
		const sides = parts( page, 'k0700006' );
		const area = await box( sides.track );
		expect( area.height ).toBe( 300 );
		const arrow = await box( sides.next );
		expect( arrow.width ).toBe( 50 );
		expect( arrow.y - area.y ).toBe( 10 );
		expect( area.x + area.width - arrow.x - arrow.width ).toBeCloseTo(
			10,
			0
		);
		const dot = await box( sides.dots.nth( 0 ) );
		expect( dot.width ).toBe( 40 );
		expect( area.y + area.height - dot.y - dot.height ).toBeCloseTo(
			20,
			0
		);
		const look = await sides.dots.nth( 1 ).evaluate( ( element ) => {
			const style = window.getComputedStyle( element, '::before' );
			return [ style.width, style.backgroundColor ];
		} );
		expect( look ).toEqual( [ '8px', 'rgb(255, 0, 0)' ] );
		await expect( sides.next ).toHaveCSS( 'opacity', '0.8' );
		await sides.next.hover();
		await expect( sides.next ).toHaveCSS(
			'background-color',
			'rgb(0, 0, 255)'
		);
		await sides.next.click();
		await isCurrent( sides, 1 );

		const outside = parts( page, 'k0700007' );
		const content = await box( outside.track );
		const prev = await box( outside.prev );
		expect( prev.x + prev.width ).toBeLessThan( content.x );
		expect( ( await box( outside.next ) ).x ).toBeGreaterThan(
			content.x + content.width
		);
		expect( ( await box( outside.dots.nth( 0 ) ) ).y ).toBeGreaterThan(
			content.y + content.height
		);

		const top = parts( page, 'k0700008' );
		expect( ( await box( top.next ) ).y ).toBeLessThan(
			( await box( top.track ) ).y
		);

		// Die ganze Leiste liegt auf dem Inhalt, der Platz bleibt gleich.
		const bar = parts( page, 'k0700011' );
		const under = await box( bar.track );
		const over = await box( bar.next );
		expect( under.width ).toBe( area.width );
		expect( over.y ).toBeGreaterThan( under.y );
		expect( over.y + over.height ).toBeLessThan( under.y + under.height );
		await bar.next.click();
		await isCurrent( bar, 1 );

		await page.setViewportSize( { width: 500, height: 900 } );
		await expect( sides.next ).toBeHidden();
		await expect( sides.dots.nth( 0 ) ).toBeVisible();
	} );

	test( 'Ziehen mit der Maus blättert um, ohne Links zu öffnen', async ( {
		page,
		requestUtils,
	} ) => {
		await open(
			page,
			requestUtils,
			[
				carousel( 'k0700009', { dragScroll: true } ),
				carousel( 'k0700010', {
					dragScroll: true,
					transition: 'fade',
				} ),
			],
			'no-preference'
		);
		const drag = async ( link, distance ) => {
			const { x, y, height } = await box( link );
			await page.mouse.move( x + 20, y + height / 2 );
			await page.mouse.down();
			await page.mouse.move( x + 20 + distance, y + height / 2, {
				steps: 8,
			} );
			await page.mouse.up();
		};
		const slides = parts( page, 'k0700009' );
		await drag( slides.slides.nth( 0 ).getByRole( 'link' ), -180 );
		await isCurrent( slides, 1 );
		await expect( slides.slides.nth( 1 ) ).toBeInViewport( {
			ratio: 0.99,
		} );
		await expect( slides.track ).not.toHaveClass( /is-dragging/ );

		const fade = parts( page, 'k0700010' );
		await drag( fade.slides.nth( 0 ).getByRole( 'link' ), -100 );
		await isCurrent( fade, 1 );
		await expect( fade.slides.nth( 0 ) ).toBeHidden();
		expect( page.url() ).not.toContain( '#ziel' );
	} );
} );

test( 'Carousel im Editor: Einstellungen und Vorschau', async ( {
	admin,
	editor,
	page,
} ) => {
	await admin.createNewPost();
	await editor.insertBlock( {
		name: 'cf65/carousel',
		innerBlocks: [ 'Eins', 'Zwei', 'Drei' ].map( ( content ) => ( {
			name: 'cf65/carousel-slide',
			attributes: { verticalAlign: 'center' },
			innerBlocks: [ { name: 'cf65/text', attributes: { content } } ],
		} ) ),
	} );
	const root = editor.canvas.locator( '[data-type="cf65/carousel"]' );
	await editor.selectBlocks( root );
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.getByRole( 'region', { name: 'Editor settings' } );
	const openPanel = async ( name ) => {
		const panel = sidebar.getByRole( 'button', { name, exact: true } );
		if ( ( await panel.getAttribute( 'aria-expanded' ) ) !== 'true' ) {
			await panel.click();
		}
	};
	const slides = root.locator( '.cf65-carousel-slide' );
	const visible = slides.filter( { visible: true } );
	await expect( visible ).toHaveCount( 1 );
	await expect( root.locator( '.cf65-carousel__dot' ) ).toHaveCount( 3 );

	await openPanel( 'Carousel' );
	await sidebar
		.getByRole( 'spinbutton', { name: 'Folien nebeneinander' } )
		.fill( '2' );
	await expect( visible ).toHaveCount( 2 );
	await expect( root.locator( '.cf65-carousel__dot' ) ).toHaveCount( 2 );

	await openPanel( 'Ablauf' );
	await sidebar
		.getByRole( 'checkbox', { name: 'Automatisch wechseln' } )
		.check();
	await expect( root.locator( '.cf65-carousel__toggle' ) ).toHaveCount( 1 );
	await openPanel( 'Pfeile & Punkte' );
	await sidebar.getByLabel( 'Lage der Pfeile' ).selectOption( 'sides' );
	await expect( root ).toHaveClass( /has-arrows-sides/ );

	const [ block ] = await editor.getBlocks();
	expect( block.attributes ).toMatchObject( {
		slidesToShow: { desktop: '2' },
		autoplay: true,
		arrowPosition: 'sides',
	} );
	// Gespeichert wird unverändertes Markup.
	expect( await editor.getEditedPostContent() ).not.toContain( 'has-arrows' );

	// Die frühere Ausrichtung der Folie erscheint im neuen Feld und geht über.
	await editor.selectBlocks( slides.first() );
	await openPanel( 'Inhalt der Folie' );
	const vertical = sidebar.getByRole( 'group', { name: 'Blöcke senkrecht' } );
	await vertical.getByRole( 'button', { name: 'Unten' } ).click();
	const [ { innerBlocks } ] = await editor.getBlocks();
	expect( innerBlocks[ 0 ].attributes.justifyContent ).toEqual( {
		desktop: 'flex-end',
	} );
	expect( innerBlocks[ 0 ].attributes.verticalAlign ).toBeUndefined();
} );
