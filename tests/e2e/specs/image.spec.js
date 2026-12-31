/**
 * Bild: Zuschnitt, Fokuspunkt, Zoom, Filter, Schatten, Farbschicht und
 * Lightbox. Der Rahmen kommt vom Server, gespeichert ist nur das Bild.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const PHOTO = '/wp-includes/images/w-logo-blue.png'; // 80 × 80 Pixel.

const image = ( id, attributes, link ) => {
	const img = `<img src="${ PHOTO }" alt="Logo"/>`;
	return `<!-- wp:cf65/image ${ JSON.stringify( {
		uniqueId: id,
		url: PHOTO,
		alt: 'Logo',
		...( link && { linkUrl: link } ),
		...attributes,
	} ) } -->\n<figure class="wp-block-cf65-image cf65-block cf65-image cf65-${ id }">${
		link ? `<a class="cf65-image__link" href="${ link }">${ img }</a>` : img
	}</figure>\n<!-- /wp:cf65/image -->`;
};

test.describe( 'Bild: Einstellungen', () => {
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

	const publish = async ( requestUtils, content ) => {
		const { id } = await requestUtils.createPage( {
			title: 'Bild',
			status: 'publish',
			content,
		} );
		created.push( id );
		return `/?page_id=${ id }`;
	};

	test( 'wirken im Frontend, auch bei Hover', async ( {
		page,
		requestUtils,
	} ) => {
		const url = await publish(
			requestUtils,
			[
				image( 'i0200001', {
					imageWidth: { desktop: '300px', mobile: '50%' },
					aspectRatio: { desktop: '3/2' },
					borderRadius: '10px',
					borderRadiusTopLeft: '0',
					focalX: { desktop: '20%' },
					zoomHover: '1.5',
					imageFilter: 'grayscale(1)',
					imageFilterHover: 'none',
					overlayColor: '#ff0000',
					overlayOpacity: '0.3',
					overlayOpacityHover: '0',
				} ),
				image( 'i0200002', { imageHeight: { desktop: '120px' } } ),
				image( 'i0200003', { imageWidth: { desktop: '60px' } } ),
				image( 'i0200004', { aspectRatio: { desktop: '1/1' } } ),
				`<!-- wp:cf65/columns {"uniqueId":"i0200005"} -->\n<div class="wp-block-cf65-columns cf65-columns cf65-i0200005"><!-- wp:cf65/column {"uniqueId":"i0200006","linkUrl":"/ziel/","linkLabel":"Ziel"} -->\n<div class="wp-block-cf65-column cf65-column cf65-i0200006 cf65-column--linked"><a class="cf65-column__link" href="/ziel/" aria-label="Ziel"></a>${ image(
					'i0200007',
					{ zoomHover: '1.2' }
				) }</div>\n<!-- /wp:cf65/column --></div>\n<!-- /wp:cf65/columns -->`,
			].join( '\n\n' )
		);
		await page.setViewportSize( { width: 1280, height: 900 } );
		await page.goto( url );

		const frame = page.locator( '.cf65-i0200001 .cf65-image__frame' );
		const img = frame.locator( 'img' );
		await expect( frame ).toHaveCSS( 'width', '300px' );
		await expect( frame ).toHaveCSS( 'height', '200px' );
		await expect( img ).toHaveCSS( 'width', '300px' );
		await expect( img ).toHaveCSS( 'height', '200px' );
		await expect( frame ).toHaveCSS( 'border-radius', '0px 10px 10px' );
		await expect( img ).toHaveCSS( 'object-position', '20% 50%' );
		await expect( img ).toHaveCSS( 'filter', 'grayscale(1)' );
		const layer = () =>
			frame.evaluate( ( element ) => {
				const style = window.getComputedStyle( element, '::after' );
				return [ style.opacity, style.backgroundImage ];
			} );
		expect( await layer() ).toEqual( [
			'0.3',
			'linear-gradient(rgb(255, 0, 0), rgb(255, 0, 0))',
		] );
		await frame.hover();
		await expect( img ).toHaveCSS(
			'transform',
			'matrix(1.5, 0, 0, 1.5, 0, 0)'
		);
		await expect( img ).toHaveCSS( 'filter', 'none' );
		await expect.poll( async () => ( await layer() )[ 0 ] ).toBe( '0' );

		// Feste Höhe füllt die Breite; ohne neue Einstellung kein Rahmen.
		const tall = page.locator( '.cf65-i0200002' );
		const [ outer, inner ] = await Promise.all( [
			tall.boundingBox(),
			tall.locator( 'img' ).boundingBox(),
		] );
		expect( Math.round( inner.height ) ).toBe( 120 );
		expect( Math.abs( inner.width - outer.width ) ).toBeLessThan( 2 );
		await expect(
			page.locator( '.cf65-i0200003 .cf65-image__frame' )
		).toHaveCount( 0 );
		await expect( page.locator( '.cf65-i0200003 img' ) ).toHaveCSS(
			'width',
			'60px'
		);

		// Nur Seitenverhältnis: natürliche Grösse, nicht null.
		const square = await page
			.locator( '.cf65-i0200004 .cf65-image__frame' )
			.boundingBox();
		expect( square.width ).toBeGreaterThan( 50 );
		expect( Math.abs( square.width - square.height ) ).toBeLessThan( 2 );

		// Ganz verlinkte Spalte: Zoom trotz darüberliegender Fläche.
		await page.locator( '.cf65-i0200006 .cf65-column__link' ).hover();
		await expect( page.locator( '.cf65-i0200007 img' ) ).toHaveCSS(
			'transform',
			'matrix(1.2, 0, 0, 1.2, 0, 0)'
		);

		await page.setViewportSize( { width: 400, height: 900 } );
		const [ figure, half ] = await Promise.all( [
			page.locator( '.cf65-i0200001' ).boundingBox(),
			frame.boundingBox(),
		] );
		expect( Math.abs( half.width - figure.width / 2 ) ).toBeLessThan( 2 );
	} );

	test( 'Lightbox: Klick, Escape, Link hat Vorrang', async ( {
		page,
		requestUtils,
	} ) => {
		const url = await publish(
			requestUtils,
			[
				image( 'i0200011', { lightbox: true, zoomHover: '1.1' } ),
				image( 'i0200012', { lightbox: true }, '/ziel/' ),
			].join( '\n\n' )
		);
		await page.goto( url );
		const open = page.getByRole( 'link', {
			name: 'Bild vergrössern: Logo',
		} );
		await expect( open ).toHaveCount( 1 );
		await expect( open ).toHaveAttribute( 'href', new RegExp( PHOTO ) );
		const dialog = page.locator( '.cf65-lightbox' );
		await expect( dialog ).toHaveCount( 1 );
		await expect( dialog ).toBeHidden();

		await expect( async () => {
			await open.click();
			await expect( dialog ).toBeVisible( { timeout: 1000 } );
		} ).toPass();
		await expect(
			dialog.getByRole( 'img', { name: 'Logo' } )
		).toBeVisible();
		await page.keyboard.press( 'Escape' );
		await expect( dialog ).toBeHidden();
		await expect( open ).toBeFocused();

		await open.press( 'Enter' );
		await expect( dialog ).toBeVisible();
		await dialog.getByRole( 'button', { name: 'Schliessen' } ).click();
		await expect( dialog ).toBeHidden();
	} );

	test( 'Skript lädt nur mit Lightbox', async ( { page, requestUtils } ) => {
		await page.goto(
			await publish( requestUtils, image( 'i0200021', {} ) )
		);
		await expect( page.locator( '.cf65-i0200021 img' ) ).toBeVisible();
		expect( await page.content() ).not.toContain( 'blocks/image/view' );
	} );

	test( 'Seitenleiste: Hover-Werte, Ecken, Fokuspunkt, Vorschau', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'cf65/image',
			attributes: { url: PHOTO, alt: 'Logo' },
		} );
		await editor.openDocumentSettingsSidebar();
		const attributes = () =>
			page.evaluate(
				() =>
					window.wp.data
						.select( 'core/block-editor' )
						.getSelectedBlock().attributes
			);
		const sidebar = page.locator( '.cf65-inspector-tabs' );
		const frame = editor.canvas.locator( '.cf65-image__frame' );
		await expect( frame ).toHaveCount( 0 );
		await sidebar.getByRole( 'tab', { name: 'Style' } ).click();
		await sidebar
			.getByRole( 'combobox', { name: 'Seitenverhältnis' } )
			.selectOption( { label: '16:9' } );
		await expect( frame ).toHaveCount( 1 );

		await sidebar
			.getByRole( 'button', { name: 'Bildausschnitt & Zoom' } )
			.click();
		await sidebar
			.getByRole( 'button', { name: 'Hover bearbeiten' } )
			.click();
		await sidebar.getByRole( 'spinbutton', { name: 'Zoom' } ).fill( '1.4' );
		const focus = sidebar.getByRole( 'group', { name: 'Fokuspunkt' } );
		await focus.getByRole( 'spinbutton' ).first().fill( '30' );
		await expect.poll( attributes ).toMatchObject( {
			aspectRatio: { desktop: '16/9' },
			zoomHover: '1.4',
			focalX: { desktop: '30%' },
			focalY: { desktop: '50%' },
		} );
		expect( ( await attributes() ).zoom ).toBeUndefined();
	} );

	test( 'Seitenleiste: eigener Schatten und Filter', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'cf65/image',
			attributes: { url: PHOTO, alt: 'Logo' },
		} );
		await editor.openDocumentSettingsSidebar();
		const sidebar = page.locator( '.cf65-inspector-tabs' );
		await sidebar.getByRole( 'tab', { name: 'Style' } ).click();
		await sidebar
			.getByRole( 'button', { name: 'Bildschatten & Filter' } )
			.click();
		await sidebar
			.getByRole( 'combobox', { name: 'Bildschatten' } )
			.selectOption( { label: 'Eigener Wert' } );
		await sidebar
			.getByRole( 'spinbutton', { name: 'Versatz waagrecht' } )
			.fill( '-8' );
		await sidebar
			.getByRole( 'checkbox', { name: 'Schatten nach innen' } )
			.check();

		// Ausgehend von einer Voreinstellung; Treffer auf eine andere
		// Voreinstellung schliesst die Regler nicht.
		const filter = sidebar.getByRole( 'combobox', { name: 'Filter' } );
		await filter.selectOption( { label: 'Schwarzweiss' } );
		await filter.selectOption( { label: 'Eigener Wert' } );
		await sidebar
			.getByRole( 'spinbutton', { name: 'Unschärfe (px)' } )
			.fill( '2' );
		await sidebar
			.getByRole( 'spinbutton', { name: 'Unschärfe (px)' } )
			.fill( '0' );
		await sidebar
			.getByRole( 'spinbutton', { name: 'Kontrast' } )
			.fill( '1.5' );
		await expect
			.poll( () =>
				page.evaluate( () => {
					const { imageShadow, imageFilter } = window.wp.data
						.select( 'core/block-editor' )
						.getSelectedBlock().attributes;
					return { imageShadow, imageFilter };
				} )
			)
			.toEqual( {
				imageShadow: 'inset -8px 6px 20px 0px rgba(0,0,0,0.2)',
				imageFilter: 'contrast(1.5) grayscale(1)',
			} );
		await expect( editor.canvas.locator( '.cf65-image img' ) ).toHaveCSS(
			'filter',
			'contrast(1.5) grayscale(1)'
		);
	} );

	test( 'Bildgrösse und Lightbox mit einem Bild der Mediathek', async ( {
		admin,
		editor,
		page,
		requestUtils,
	}, testInfo ) => {
		const file = testInfo.outputPath( 'foto.png' );
		await page.setViewportSize( { width: 1200, height: 800 } );
		await page.screenshot( { path: file } );
		const media = await requestUtils.uploadMedia( file );
		const size = media.media_details.sizes.medium;
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'cf65/image',
			attributes: {
				id: media.id,
				url: media.source_url,
				alt: 'Foto',
				width: 1200,
				height: 800,
				lightbox: true,
			},
		} );
		await editor.openDocumentSettingsSidebar();
		await page
			.locator( '.cf65-inspector-tabs' )
			.getByRole( 'combobox', { name: 'Bildgrösse' } )
			.selectOption( 'medium' );
		await expect
			.poll( () =>
				page.evaluate( () => {
					const { url, width, height } = window.wp.data
						.select( 'core/block-editor' )
						.getSelectedBlock().attributes;
					return { url, width, height };
				} )
			)
			.toEqual( {
				url: size.source_url,
				width: size.width,
				height: size.height,
			} );
		const postId = await editor.publishPost();
		await page.goto( `/?p=${ postId }` );
		// Klein auf der Seite, Original in der Lightbox.
		await expect( page.locator( '.cf65-image__open' ) ).toHaveAttribute(
			'href',
			media.source_url
		);
		await requestUtils.rest( {
			method: 'DELETE',
			path: `/wp/v2/media/${ media.id }`,
			params: { force: true },
		} );
	} );
} );
