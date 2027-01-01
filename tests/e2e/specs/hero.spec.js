/**
 * Hero: Link, Farbschicht, Inhalt als Box, Hintergrund pro Gerät, Verlauf
 * und Hintergrundvideo.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const PICTURE = '/wp-includes/images/w-logo-blue.png';
const SMALL = '/wp-includes/images/spinner.gif';

const hero = ( id, attributes, link = '' ) =>
	`<!-- wp:cf65/hero ${ JSON.stringify( {
		uniqueId: id,
		...attributes,
	} ) } -->\n<section class="wp-block-cf65-hero cf65-block cf65-hero cf65-${ id }${
		link ? ' cf65-hero--linked' : ''
	}">${ link }<div class="cf65-hero__inner"><!-- wp:paragraph {"className":"inhalt"} -->\n<p class="inhalt">Inhalt mit <a href="#innen">Link</a></p>\n<!-- /wp:paragraph --></div></section>\n<!-- /wp:cf65/hero -->`;

const styles = ( locator, names, pseudo ) =>
	locator.evaluate(
		( element, [ list, part ] ) => {
			const computed = window.getComputedStyle( element, part );
			return Object.fromEntries(
				list.map( ( name ) => [
					name,
					computed.getPropertyValue( name ),
				] )
			);
		},
		[ names, pseudo ]
	);

test.describe( 'Hero: Einstellungen', () => {
	let id;
	const open = async ( page, requestUtils, blocks ) => {
		( { id } = await requestUtils.createPage( {
			title: 'Hero-Stile',
			status: 'publish',
			content: blocks.join( '\n\n' ),
		} ) );
		await page.setViewportSize( { width: 1280, height: 900 } );
		await page.goto( `/?page_id=${ id }` );
	};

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

	test( 'Link über den ganzen Hero', async ( { page, requestUtils } ) => {
		await open( page, requestUtils, [
			hero(
				'h0900001',
				{ linkUrl: '#ziel', linkLabel: 'Zum Ziel' },
				'<a class="cf65-hero__link" href="#ziel" aria-label="Zum Ziel"></a>'
			),
		] );
		const root = page.locator( '.cf65-h0900001' );
		await root.click( { position: { x: 20, y: 20 } } );
		await expect( page ).toHaveURL( /#ziel$/ );
		await root.getByRole( 'link', { name: 'Link', exact: true } ).click();
		await expect( page ).toHaveURL( /#innen$/ );
	} );

	test( 'Farbschicht, Textfarbe bei Hover und Inhalt als Box', async ( {
		page,
		requestUtils,
	} ) => {
		await open( page, requestUtils, [
			hero( 'h0900002', {
				textColor: '#ffffff',
				textColorHover: '#ffff00',
				overlayColor: '#000000',
				overlayColor2: '#ff0000',
				overlayAngle: '90deg',
				overlayOpacity: '0.35',
				overlayOpacityHover: '0.9',
				overlayBlend: 'multiply',
				contentWidth: { desktop: '400px' },
				contentBackground: '#123456',
				contentPaddingBlock: { desktop: '20px' },
				contentBorderRadius: '12px',
				contentBorderWidth: { desktop: '2px' },
				contentBorderStyle: 'solid',
			} ),
		] );
		const root = page.locator( '.cf65-h0900002' );
		const layer = [ 'background-image', 'opacity', 'mix-blend-mode' ];
		expect( await styles( root, layer, '::before' ) ).toEqual( {
			'background-image':
				'linear-gradient(90deg, rgb(0, 0, 0), rgb(255, 0, 0))',
			opacity: '0.35',
			'mix-blend-mode': 'multiply',
		} );
		const inner = root.locator( '.cf65-hero__inner' );
		expect(
			await styles( inner, [
				'background-color',
				'padding-top',
				'border-top-left-radius',
				'border-top-width',
				'width',
			] )
		).toEqual( {
			'background-color': 'rgb(18, 52, 86)',
			'padding-top': '20px',
			'border-top-left-radius': '12px',
			'border-top-width': '2px',
			width: '400px',
		} );
		await root.hover( { position: { x: 10, y: 10 } } );
		await expect( root ).toHaveCSS( 'color', 'rgb(255, 255, 0)' );
		await expect
			.poll(
				async () =>
					( await styles( root, [ 'opacity' ], '::before' ) ).opacity
			)
			.toBe( '0.9' );
	} );

	test( 'Hintergrund: Verlauf, Bild pro Gerät, fixiert', async ( {
		page,
		requestUtils,
	} ) => {
		await open( page, requestUtils, [
			hero( 'h0900003', {
				styleBackgroundColor: '#111111',
				styleBackgroundColor2: '#222222',
				styleBackgroundAngle: '45deg',
			} ),
			hero( 'h0900004', {
				styleBackgroundImage: { url: PICTURE },
				styleBackgroundImages: { mobile: { url: SMALL } },
				styleBackgroundFocusX: { desktop: '20%', mobile: '80%' },
				styleBackgroundFocusY: { desktop: '10%' },
				styleBackgroundAttachment: {
					desktop: 'fixed',
					tablet: 'scroll',
				},
				styleBackgroundBlend: 'multiply',
			} ),
		] );
		await expect( page.locator( '.cf65-h0900003' ) ).toHaveCSS(
			'background-image',
			'linear-gradient(45deg, rgba(0, 0, 0, 0), rgb(34, 34, 34))'
		);
		const root = page.locator( '.cf65-h0900004' );
		const names = [
			'background-position',
			'background-attachment',
			'background-blend-mode',
			'background-size',
		];
		await expect( root ).toHaveCSS(
			'background-image',
			/w-logo-blue\.png/
		);
		expect( await styles( root, names ) ).toEqual( {
			'background-position': '20% 10%',
			'background-attachment': 'fixed',
			'background-blend-mode': 'multiply',
			'background-size': 'cover',
		} );
		await page.setViewportSize( { width: 500, height: 900 } );
		await expect( root ).toHaveCSS( 'background-image', /spinner\.gif/ );
		expect( await styles( root, names.slice( 0, 2 ) ) ).toEqual( {
			'background-position': '80% 10%',
			'background-attachment': 'scroll',
		} );
	} );

	test( 'Hintergrundvideo mit Pause-Knopf', async ( {
		page,
		requestUtils,
	} ) => {
		await page.emulateMedia( { reducedMotion: 'no-preference' } );
		// Es geht um die Steuerung, nicht um das Abspielen selbst.
		await page.addInitScript( () => {
			window.cf65Plays = [];
			window.HTMLMediaElement.prototype.play = function () {
				window.cf65Plays.push( 'play' );
				return Promise.resolve();
			};
			window.HTMLMediaElement.prototype.pause = function () {
				window.cf65Plays.push( 'pause' );
			};
		} );
		const last = () =>
			page.evaluate( () => window.cf65Plays.at( -1 ) ?? 'nie' );
		await open( page, requestUtils, [
			hero( 'h0900005', {
				styleBackgroundColor: '#333333',
				cf65BackgroundVideo: {
					url: 'https://example.org/film.mp4',
					hideMobile: true,
				},
			} ),
		] );
		const root = page.locator( '.cf65-h0900005' );
		const video = root.locator( 'video' );
		expect( await video.boundingBox() ).toEqual( await root.boundingBox() );
		await expect.poll( last ).toBe( 'play' );
		await root
			.getByRole( 'button', { name: 'Hintergrundvideo anhalten' } )
			.click();
		await expect.poll( last ).toBe( 'pause' );
		await expect(
			root.getByRole( 'button', { name: 'Hintergrundvideo abspielen' } )
		).toBeVisible();

		await page.setViewportSize( { width: 500, height: 900 } );
		await expect( video ).toBeHidden();
		await expect( root.locator( 'button' ) ).toBeHidden();

		// Reduzierte Bewegung: startet erst auf Klick.
		await page.setViewportSize( { width: 1280, height: 900 } );
		await page.emulateMedia( { reducedMotion: 'reduce' } );
		await page.reload();
		const start = root.getByRole( 'button', {
			name: 'Hintergrundvideo abspielen',
		} );
		await expect( start ).toBeVisible();
		expect( await last() ).not.toBe( 'play' );
		await start.click();
		await expect.poll( last ).toBe( 'play' );
	} );

	test( 'Seitenleiste: Hintergrund und Video', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'cf65/hero',
			attributes: {
				styleBackgroundImage: { url: PICTURE },
				styleBackgroundPosition: 'top center',
			},
		} );
		const root = editor.canvas.locator( '.cf65-hero' );
		await editor.selectBlocks( root );
		await editor.openDocumentSettingsSidebar();
		const sidebar = page.getByRole( 'region', {
			name: /Editor settings|Editor-Einstellungen/,
		} );
		await sidebar.getByRole( 'tab', { name: 'Style' } ).click();
		const panel = ( name ) =>
			sidebar.getByRole( 'button', { name, exact: true } );
		const attribute = ( name ) =>
			page.evaluate(
				( key ) =>
					window.wp.data
						.select( 'core/block-editor' )
						.getSelectedBlock()?.attributes[ key ],
				name
			);

		await panel( 'Hintergrundbild' ).click();
		await sidebar
			.getByRole( 'checkbox', { name: 'Beim Scrollen stehen bleiben' } )
			.check();
		expect( await attribute( 'styleBackgroundAttachment' ) ).toEqual( {
			desktop: 'fixed',
			tablet: 'scroll',
		} );
		// Der Fokuspunkt beginnt bei der früher gewählten Position.
		const top = sidebar.getByRole( 'spinbutton', {
			name: /Focal point top position|Fokuspunkt/,
		} );
		await expect( top.first() ).toHaveValue( '0' );

		await panel( 'Hintergrundvideo' ).click();
		const address = sidebar.getByRole( 'textbox', {
			name: 'Adresse der Videodatei',
		} );
		await address.fill( 'https://vimeo.com/1' );
		await expect( root.locator( 'video' ) ).toHaveCount( 0 );
		await address.fill( 'https://example.org/film.mp4' );
		await expect( root.locator( 'video' ) ).toHaveCount( 1 );
		await expect( root ).toHaveClass( /cf65-has-bg-video/ );
		expect( await attribute( 'cf65BackgroundVideo' ) ).toEqual( {
			url: 'https://example.org/film.mp4',
		} );
	} );
} );
