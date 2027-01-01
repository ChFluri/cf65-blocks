/**
 * Video Popup: Vorschau, Play-Button, Hover und Optionen für Dateien.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const TRIANGLE =
	'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5v13l10.5-6.5z"></path></svg>';
const IMAGE = '/wp-includes/images/media/video.png';

/**
 * Gespeichertes Markup (siehe save.js).
 *
 * @param {string} id         Block-ID.
 * @param {Object} attributes Attribute.
 * @return {string} Block.
 */
const video = ( id, attributes ) => {
	const all = {
		uniqueId: id,
		videoUrl: 'https://vimeo.com/76979871',
		...attributes,
	};
	const only = all.buttonOnly;
	return [
		`<!-- wp:cf65/video-popup ${ JSON.stringify( all ) } -->`,
		`<div class="wp-block-cf65-video-popup cf65-block cf65-video-popup cf65-${ id }${
			only ? ' is-button-only' : ''
		}"><a class="cf65-video-popup__link" href="${
			all.videoUrl
		}" aria-label="Video abspielen">${
			all.imageUrl && ! only
				? `<img src="${ all.imageUrl }" alt="" width="48" height="64"/>`
				: ''
		}<span class="cf65-video-popup__play">${
			all.icon
				? `<span class="cf65-icon-slot" data-cf65-icon="${ all.icon }" aria-hidden="true"></span>`
				: TRIANGLE
		}</span></a></div>`,
		'<!-- /wp:cf65/video-popup -->',
	].join( '\n' );
};

test.describe( 'Video Popup: Einstellungen', () => {
	test( 'wirken im Frontend', async ( { page, requestUtils } ) => {
		const { id } = await requestUtils.createPage( {
			title: 'Video-Stile',
			status: 'publish',
			content: [
				video( 'w0600001', {
					buttonOnly: true,
					imageUrl: IMAGE,
					textAlign: { desktop: 'center', mobile: 'right' },
					playSizeResponsive: { desktop: '78px', mobile: '50px' },
					iconSize: { desktop: '28px' },
					playBackground: '#ffb700',
					playBackgroundHover: '#00ff00',
					hoverEffect: 'none',
					// Gilt ohne Vorschau nicht.
					previewBorderWidth: { desktop: '5px' },
					previewHeight: { desktop: '300px' },
				} ),
				video( 'w0600002', {
					imageUrl: IMAGE,
					width: 48,
					height: 64,
					icon: 'star',
					previewWidth: { desktop: '240px' },
					previewRatio: { desktop: 'auto' },
					overlayColor: '#000000',
					overlayOpacity: '0.5',
					overlayOpacityHover: '0.2',
					zoomHover: '1.5',
					previewBorderWidth: { desktop: '3px' },
					previewBorderColorHover: '#ff0000',
					playBorderWidth: { desktop: '2px' },
					playBorderColor: '#0000ff',
					playRadius: '10px',
				} ),
				video( 'w0600003', {} ),
			].join( '\n\n' ),
		} );
		try {
			await page.emulateMedia( { reducedMotion: 'reduce' } );
			await page.setViewportSize( { width: 1280, height: 900 } );
			await page.goto( `/?page_id=${ id }` );
			const parts = ( name ) => {
				const root = page.locator( `.cf65-${ name }` );
				return {
					root,
					link: root.locator( '.cf65-video-popup__link' ),
					play: root.locator( '.cf65-video-popup__play' ),
				};
			};
			const box = ( locator ) => locator.boundingBox();
			const after = ( locator, property ) =>
				locator.evaluate(
					( element, name ) =>
						window
							.getComputedStyle( element, '::after' )
							.getPropertyValue( name ),
					property
				);

			const only = parts( 'w0600001' );
			const [ root, link ] = [
				await box( only.root ),
				await box( only.link ),
			];
			expect( link.width ).toBe( 78 );
			expect( link.height ).toBe( 78 );
			expect( link.x + 39 ).toBeCloseTo( root.x + root.width / 2, 0 );
			await expect( only.link ).toHaveCSS(
				'background-color',
				'rgba(0, 0, 0, 0)'
			);
			await expect( only.play.locator( 'svg' ) ).toHaveCSS(
				'width',
				'28px'
			);
			await expect( only.play ).toHaveCSS(
				'background-color',
				'rgb(255, 183, 0)'
			);
			// Hover gilt auf dem Knopf, nicht im leeren Bereich daneben.
			await page.mouse.move( root.x + 5, root.y + 5 );
			await expect( only.play ).toHaveCSS(
				'background-color',
				'rgb(255, 183, 0)'
			);
			await only.link.hover();
			await expect( only.play ).toHaveCSS(
				'background-color',
				'rgb(0, 255, 0)'
			);
			await expect( only.play ).toHaveCSS( 'transform', 'none' );

			const preview = parts( 'w0600002' );
			await expect( preview.link ).toHaveCSS( 'width', '240px' );
			// „Original“: 234 px innen, Bild 48 × 64, dazu der Rahmen.
			expect( ( await box( preview.link ) ).height ).toBeCloseTo(
				( 234 * 64 ) / 48 + 6,
				0
			);
			await expect( preview.play.locator( 'svg' ) ).toBeVisible();
			await expect( preview.play ).toHaveCSS(
				'border-top-color',
				'rgb(0, 0, 255)'
			);
			await expect( preview.play ).toHaveCSS( 'border-radius', '10px' );
			expect( await after( preview.link, 'opacity' ) ).toBe( '0.5' );
			await preview.link.hover( { position: { x: 10, y: 10 } } );
			await expect( preview.link ).toHaveCSS(
				'border-top-color',
				'rgb(255, 0, 0)'
			);
			await expect( preview.link.locator( 'img' ) ).toHaveCSS(
				'transform',
				'matrix(1.5, 0, 0, 1.5, 0, 0)'
			);
			expect( await after( preview.link, 'opacity' ) ).toBe( '0.2' );

			// Ohne Einstellungen wie bisher: volle Breite, 16:9, 72 px.
			const plain = parts( 'w0600003' );
			const size = await box( plain.link );
			expect( size.width ).toBe( ( await box( plain.root ) ).width );
			expect( size.width / size.height ).toBeCloseTo( 16 / 9, 1 );
			await expect( plain.play ).toHaveCSS( 'width', '72px' );

			await page.setViewportSize( { width: 400, height: 800 } );
			await expect( only.link ).toHaveCSS( 'width', '50px' );
			const [ small, button ] = [
				await box( only.root ),
				await box( only.link ),
			];
			expect( button.x + button.width ).toBeCloseTo(
				small.x + small.width,
				0
			);
		} finally {
			await requestUtils.rest( {
				method: 'DELETE',
				path: `/wp/v2/pages/${ id }`,
				params: { force: true },
			} );
		}
	} );

	test( 'Videodatei nur mit Adresse: Popup mit Optionen', async ( {
		page,
		requestUtils,
	} ) => {
		const origin = process.env.WP_BASE_URL ?? 'http://localhost:8889';
		const videoUrl = `${ origin }/wp-content/uploads/film.mp4`;
		const { id } = await requestUtils.createPage( {
			title: 'Video-Datei',
			status: 'publish',
			content: [
				video( 'w0600004', {
					videoUrl,
					videoLoop: true,
					videoDownload: false,
				} ),
				video( 'w0600005', { videoUrl } ),
			].join( '\n\n' ),
		} );
		try {
			await page.goto( `/?page_id=${ id }` );
			const open = async ( name ) => {
				const root = page.locator( `.cf65-${ name }` );
				await root.getByRole( 'link' ).click();
				await expect( root.getByRole( 'dialog' ) ).toBeVisible();
				return root.locator( 'video' );
			};
			const first = await open( 'w0600004' );
			await expect( first ).toHaveAttribute( 'src', videoUrl );
			await expect( first ).toHaveJSProperty( 'loop', true );
			await expect( first ).toHaveAttribute(
				'controlslist',
				'nodownload'
			);
			await page.keyboard.press( 'Escape' );
			const second = await open( 'w0600005' );
			await expect( second ).toHaveJSProperty( 'loop', false );
			await expect( second ).not.toHaveAttribute( 'controlslist' );
		} finally {
			await requestUtils.rest( {
				method: 'DELETE',
				path: `/wp/v2/pages/${ id }`,
				params: { force: true },
			} );
		}
	} );

	test( 'im Editor: alte Grösse zieht um, nur Play-Button', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'cf65/video-popup',
			attributes: {
				videoUrl: 'https://vimeo.com/76979871',
				imageUrl: IMAGE,
				playSize: '60px',
			},
		} );
		await editor.openDocumentSettingsSidebar();
		const sidebar = page.getByRole( 'region', {
			name: 'Editor settings',
		} );
		const openPanel = async ( name ) => {
			const panel = sidebar.getByRole( 'button', { name, exact: true } );
			if ( ( await panel.getAttribute( 'aria-expanded' ) ) !== 'true' ) {
				await panel.click();
			}
		};
		await openPanel( 'Vorschau' );
		await expect(
			editor.canvas.locator( '.cf65-video-popup img' )
		).toHaveCount( 1 );
		await sidebar
			.getByRole( 'checkbox', { name: 'Nur Play-Button zeigen' } )
			.check();
		await expect(
			editor.canvas.locator( '.cf65-video-popup img' )
		).toHaveCount( 0 );

		await sidebar.getByRole( 'tab', { name: 'Style' } ).click();
		await openPanel( 'Play-Button' );
		const size = sidebar.getByRole( 'spinbutton', {
			name: 'Grösse Play-Button',
		} );
		await expect( size ).toHaveValue( '60' );
		await size.fill( '90' );
		await expect(
			sidebar.getByRole( 'button', { name: 'Farbschicht über dem Bild' } )
		).toHaveCount( 0 );
		const [ block ] = await editor.getBlocks();
		expect( block.attributes ).toMatchObject( {
			buttonOnly: true,
			imageUrl: IMAGE,
			playSizeResponsive: { desktop: '90px' },
		} );
		expect( block.attributes.playSize ).toBeUndefined();
		await expect(
			editor.canvas.locator( '.cf65-video-popup__link' )
		).toHaveCSS( 'width', '90px' );
	} );
} );
