/**
 * Phase 7A: Transform und Motion Effects (Tab „Erweitert“).
 * Phase 7B: Shape Divider, Blob-Masken, Icon-Verläufe und -Formen.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const BASE_URL = process.env.WP_BASE_URL ?? 'http://localhost:8889';

// Abstand, damit Blöcke erst nach dem Scrollen sichtbar sind.
const SPACER =
	'<!-- wp:spacer {"height":"1600px"} -->\n<div style="height:1600px" aria-hidden="true" class="wp-block-spacer"></div>\n<!-- /wp:spacer -->';

const created = [];

/**
 * @param {Object} requestUtils Request-Utils.
 * @param {Object} data         Beitragsdaten.
 * @return {Promise<Object>} Beitrag.
 */
const createPost = async ( requestUtils, data ) => {
	const post = await requestUtils.rest( {
		path: '/wp/v2/posts',
		method: 'POST',
		data: { status: 'publish', ...data },
	} );
	created.push( post.id );
	return post;
};

/**
 * @param {string} id    uniqueId.
 * @param {Object} attrs Weitere Attribute.
 * @return {string} Markup eines Text-Blocks.
 */
const textBlock = ( id, attrs ) =>
	`<!-- wp:cf65/text ${ JSON.stringify( {
		uniqueId: id,
		content: 'Bewegt',
		...attrs,
	} ) } -->
<p class="wp-block-cf65-text cf65-block cf65-text cf65-${ id }">Bewegt</p>
<!-- /wp:cf65/text -->`;

/**
 * Seite als Besucher öffnen.
 *
 * @param {import('@playwright/test').Page} page      Editor-Seite.
 * @param {number}                          postId    Beitrag.
 * @param {Object}                          [options] Kontext-Optionen.
 * @return {Promise<Object>} { front, close }.
 */
async function visit( page, postId, options = {} ) {
	const visitor = await page
		.context()
		.browser()
		.newContext( {
			baseURL: BASE_URL,
			viewport: { width: 1280, height: 900 },
			storageState: { cookies: [], origins: [] },
			// wp-scripts setzt in der Konfiguration „Bewegung reduzieren“.
			reducedMotion: 'no-preference',
			...options,
		} );
	const front = await visitor.newPage();
	await front.goto( `/?p=${ postId }` );
	return { front, close: () => visitor.close() };
}

/**
 * Berechneter Stil eines Elements.
 *
 * @param {import('@playwright/test').Locator} locator  Element.
 * @param {string}                             property CSS-Eigenschaft.
 * @return {Promise<string>} Wert.
 */
const css = ( locator, property ) =>
	locator.evaluate(
		( element, name ) =>
			window.getComputedStyle( element ).getPropertyValue( name ),
		property
	);

test.describe( 'Transform und Motion Effects', () => {
	test.afterAll( async ( { requestUtils } ) => {
		for ( const id of created.splice( 0 ) ) {
			await requestUtils.rest( {
				path: `/wp/v2/posts/${ id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
	} );

	test( 'Transform: Werte, Hover und Stylesheet nur bei Bedarf', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Transform',
			content: [
				textBlock( 'tr4nsf01', {
					styleRotate: { desktop: '90deg' },
					styleTranslateY: { desktop: '-10px' },
					styleScaleHover: '2',
				} ),
				textBlock( 'pl4in001', {} ),
			].join( '\n\n' ),
		} );
		const { front, close } = await visit( page, post.id );

		const block = front.locator( '.cf65-tr4nsf01' );
		await expect( block ).toHaveClass( /cf65-transform(\s|$)/ );
		await expect( block ).toHaveClass( /cf65-transform-hover/ );
		await expect( front.locator( '.cf65-pl4in001' ) ).not.toHaveClass(
			/cf65-transform/
		);
		await expect(
			front.locator( '#cf65-blocks-advanced-css' )
		).toHaveCount( 1 );
		// Ohne Motion kein Skript.
		await expect( front.locator( '#cf65-blocks-motion-js' ) ).toHaveCount(
			0
		);

		// 90° gedreht, 10px nach oben: matrix(0, 1, -1, 0, 0, -10).
		await expect
			.poll( () => css( block, 'transform' ) )
			.toBe( 'matrix(0, 1, -1, 0, 0, -10)' );

		await block.hover( { force: true } );
		await expect
			.poll( () => css( block, 'transform' ) )
			.toBe( 'matrix(0, 2, -2, 0, 0, -10)' );
		await close();
	} );

	test( 'Einblenden: erst beim Sichtbarwerden, Skript nur bei Bedarf', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Einblenden',
			content: [
				SPACER,
				textBlock( 'm0t10n01', {
					cf65Motion: {
						type: 'entrance',
						preset: 'from-bottom',
						duration: 300,
					},
				} ),
			].join( '\n\n' ),
		} );
		const { front, close } = await visit( page, post.id );
		const block = front.locator( '.cf65-m0t10n01' );

		await expect( block ).toHaveClass( /cf65-motion-in/ );
		await expect( block ).toHaveAttribute(
			'style',
			/--cf65-m-y:40px;--cf65-m-opacity:0;--cf65-m-duration:300ms/
		);
		await expect( front.locator( '#cf65-blocks-motion-js' ) ).toHaveCount(
			1
		);
		// Noch nicht sichtbar: Startzustand.
		await expect( block ).not.toHaveClass( /is-cf65-in/ );
		expect( await css( block, 'opacity' ) ).toBe( '0' );

		await block.scrollIntoViewIfNeeded();
		await expect( block ).toHaveClass( /is-cf65-in/ );
		await expect.poll( () => css( block, 'opacity' ) ).toBe( '1' );
		await expect.poll( () => css( block, 'translate' ) ).toBe( 'none' );
		await close();
	} );

	test( 'Bewegung reduzieren: Block steht sofort da', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Reduziert',
			content: [
				SPACER,
				textBlock( 'r3duc3d1', {
					cf65Motion: { type: 'entrance', preset: 'fade' },
				} ),
				textBlock( 'r3duc3d2', {
					cf65Motion: { type: 'scroll', scrollOpacity: 'in-out' },
				} ),
			].join( '\n\n' ),
		} );
		const { front, close } = await visit( page, post.id, {
			reducedMotion: 'reduce',
		} );

		expect(
			await css( front.locator( '.cf65-r3duc3d1' ), 'opacity' )
		).toBe( '1' );
		expect(
			await css( front.locator( '.cf65-r3duc3d2' ), 'animation-name' )
		).toBe( 'none' );
		await close();
	} );

	test( 'Scrollen: Scroll-Timeline, Abschalten pro Gerät', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Scrollen',
			content: [
				SPACER,
				textBlock( 'scr0ll01', {
					cf65Motion: {
						type: 'scroll',
						scrollOpacity: 'in',
						scrollY: 100,
					},
				} ),
				textBlock( 'scr0ll02', {
					cf65Motion: {
						type: 'scroll',
						scrollRotate: 20,
						off: [ 'desktop' ],
					},
				} ),
				SPACER,
			].join( '\n\n' ),
		} );
		const { front, close } = await visit( page, post.id );
		const block = front.locator( '.cf65-scr0ll01' );

		// Chromium kann view(): kein Skript-Ersatz.
		await expect( block ).not.toHaveClass( /cf65-motion-js/ );
		expect( await css( block, 'animation-name' ) ).toBe(
			'cf65-ms-move, cf65-ms-fade-in'
		);
		expect( await css( block, 'animation-timeline' ) ).toBe( 'view()' );

		// Block knapp im Fenster: noch fast durchsichtig.
		await front.evaluate( () => {
			const element = document.querySelector( '.cf65-scr0ll01' );
			const top = element.getBoundingClientRect().top + window.scrollY;
			window.scrollTo( 0, top - window.innerHeight + 20 );
		} );
		await expect
			.poll( async () => Number( await css( block, 'opacity' ) ) )
			.toBeLessThan( 0.3 );

		// In der Mitte: voll sichtbar.
		await front.evaluate( () => {
			const element = document.querySelector( '.cf65-scr0ll01' );
			const rect = element.getBoundingClientRect();
			window.scrollBy(
				0,
				rect.top + rect.height / 2 - window.innerHeight / 2
			);
		} );
		await expect
			.poll( async () => Number( await css( block, 'opacity' ) ) )
			.toBeGreaterThan( 0.95 );

		// Auf Desktop abgeschaltet.
		expect(
			await css( front.locator( '.cf65-scr0ll02' ), 'animation-name' )
		).toBe( 'none' );
		await close();
	} );

	test( 'Guard: ungültige Bewegung und Werte werden beim Speichern entfernt', async ( {
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Guard Motion',
			content: textBlock( 'gu4rd001', {
				cf65Motion: {
					type: 'entrance',
					preset: 'fade',
					x: '1px;}body{display:none',
					evil: '<script>',
				},
				styleRotate: { desktop: '10deg;color:red' },
			} ),
		} );
		const saved = await requestUtils.rest( {
			path: `/wp/v2/posts/${ post.id }`,
			params: { context: 'edit' },
		} );
		expect( saved.content.raw ).toContain(
			'"cf65Motion":{"type":"entrance","preset":"fade"}'
		);
		expect( saved.content.raw ).not.toContain( 'styleRotate' );
		expect( saved.content.raw ).not.toContain( 'evil' );
	} );

	test( 'Editor: Panels im Tab „Erweitert“, Transform und Vorschau', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Erweitert Editor',
			status: 'draft',
			content: textBlock( 'e4dv4nc1', {
				styleRotate: { desktop: '90deg' },
			} ),
		} );

		await admin.editPost( post.id );
		const block = editor.canvas.locator( '.cf65-e4dv4nc1' );
		await block.click();
		await editor.openDocumentSettingsSidebar();
		await page
			.locator( '.interface-complementary-area' )
			.getByRole( 'tab', { name: /^(Block)$/ } )
			.click();
		const sidebar = page.locator( '.cf65-inspector-tabs' );
		await sidebar.getByRole( 'tab', { name: 'Erweitert' } ).click();

		// Transform wirkt im Editor.
		await expect( block ).toHaveClass( /cf65-transform/ );
		await expect
			.poll( () => css( block, 'transform' ) )
			.toBe( 'matrix(0, 1, -1, 0, 0, 0)' );
		await sidebar.getByRole( 'button', { name: 'Transformieren' } ).click();
		await expect(
			sidebar.getByRole( 'button', {
				name: 'Transformieren zurücksetzen',
			} )
		).toBeVisible();

		// Bewegung wählen, Vorschau abspielen.
		await sidebar
			.getByRole( 'button', { name: 'Bewegungseffekte' } )
			.click();
		await sidebar
			.getByRole( 'combobox', { name: 'Effekt' } )
			.selectOption( 'entrance' );
		await sidebar
			.getByRole( 'combobox', { name: 'Art' } )
			.selectOption( 'zoom-in' );
		await expect( block ).not.toHaveClass( /cf65-motion-in/ );
		await sidebar
			.getByRole( 'button', { name: 'Vorschau abspielen' } )
			.click();
		await expect( block ).toHaveClass( /cf65-motion-in/ );
		await expect( block ).not.toHaveClass( /cf65-motion-in/, {
			timeout: 3000,
		} );

		const attributes = await page.evaluate( () =>
			window.wp.data.select( 'core/block-editor' ).getSelectedBlock()
		);
		expect( attributes.isValid ).toBe( true );
		expect( attributes.attributes.cf65Motion ).toEqual( {
			type: 'entrance',
			preset: 'zoom-in',
		} );
	} );
} );

/**
 * @param {string} id    uniqueId.
 * @param {Object} attrs Weitere Attribute.
 * @return {string} Markup eines Hero-Blocks mit Text.
 */
const heroBlock = ( id, attrs ) =>
	`<!-- wp:cf65/hero ${ JSON.stringify( { uniqueId: id, ...attrs } ) } -->
<section class="wp-block-cf65-hero cf65-block cf65-hero cf65-${ id }"><div class="cf65-hero__inner"><!-- wp:cf65/text {"uniqueId":"t${ id.slice(
		1
	) }","content":"Abschnitt"} -->
<p class="wp-block-cf65-text cf65-block cf65-text cf65-t${ id.slice(
		1
	) }">Abschnitt</p>
<!-- /wp:cf65/text --></div></section>
<!-- /wp:cf65/hero -->`;

/**
 * @param {string} id    uniqueId.
 * @param {Object} attrs Weitere Attribute.
 * @return {string} Markup eines Icon-Blocks.
 */
const iconBlock = ( id, attrs ) =>
	`<!-- wp:cf65/icon ${ JSON.stringify( {
		uniqueId: id,
		icon: 'heart',
		size: { desktop: '48px' },
		...attrs,
	} ) } -->
<div class="wp-block-cf65-icon cf65-block cf65-icon cf65-${ id }"><span class="cf65-icon-slot" data-cf65-icon="heart" aria-hidden="true"></span></div>
<!-- /wp:cf65/icon -->`;

const IMAGE_URL = '/wp-includes/images/w-logo-blue.png';

test.describe( 'Formen und Verläufe', () => {
	test.afterAll( async ( { requestUtils } ) => {
		for ( const id of created.splice( 0 ) ) {
			await requestUtils.rest( {
				path: `/wp/v2/posts/${ id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
	} );

	test( 'Shape Divider: Lagen oben und unten im Frontend', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Divider',
			content: heroBlock( 'd1v1d3r1', {
				minHeight: { desktop: '400px' },
				cf65Dividers: {
					top: [ { shape: 'curve', color: '#ff0000' } ],
					bottom: [
						{
							shape: 'waves',
							color: '#00ff00',
							opacity: 0.5,
							height: { desktop: '120px' },
						},
						{ shape: 'waves', flipX: true },
					],
				},
			} ),
		} );
		const { front, close } = await visit( page, post.id );
		const hero = front.locator( '.cf65-d1v1d3r1' );

		await expect( hero ).toHaveClass( /cf65-has-dividers/ );
		expect( await css( hero, 'position' ) ).toBe( 'relative' );
		// Gespeichertes Markup unverändert, SVG erst beim Rendern.
		await expect( hero.locator( '> .cf65-dividers--top svg' ) ).toHaveCount(
			1
		);
		const bottom = hero.locator( '> .cf65-dividers--bottom svg' );
		await expect( bottom ).toHaveCount( 2 );
		await expect( bottom.first() ).toHaveAttribute(
			'style',
			'fill:#00ff00;opacity:0.5;--cf65-dv-h:120px'
		);
		await expect( bottom.nth( 1 ) ).toHaveClass( /is-flip-x/ );
		expect( await css( bottom.nth( 1 ), 'fill' ) ).toBe(
			'rgb(255, 255, 255)'
		);

		// Unten bündig, 120px hoch; oben bündig am oberen Rand.
		const box = await hero.boundingBox();
		const layer = await bottom.first().boundingBox();
		expect( Math.round( layer.height ) ).toBe( 120 );
		expect(
			Math.abs( layer.y + layer.height - ( box.y + box.height ) )
		).toBeLessThanOrEqual( 1 );
		const top = await hero
			.locator( '> .cf65-dividers--top svg' )
			.boundingBox();
		expect( Math.abs( top.y - box.y ) ).toBeLessThanOrEqual( 1 );
		expect( Math.round( top.height ) ).toBe( 80 );
		await close();
	} );

	test( 'Rahmen-Animation: Licht im Frontend, ohne Skript', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Rahmen-Animation',
			content: heroBlock( 'b0rd3r01', {
				styleBorderWidth: '3px',
				styleBorderStyle: 'solid',
				styleBorderRadius: '16px',
				cf65BorderAnimation: { type: 'light', color: '#00ffff' },
			} ),
		} );
		const { front, close } = await visit( page, post.id );
		const hero = front.locator( '.cf65-b0rd3r01' );
		const light = hero.locator( '> .cf65-border-anim' );

		await expect( hero ).toHaveClass( /cf65-has-border-anim/ );
		await expect( light ).toHaveCount( 1 );
		await expect( front.locator( '#cf65-blocks-motion-js' ) ).toHaveCount(
			0
		);
		// Genau auf dem Rahmen, gleicher Radius.
		expect( await light.boundingBox() ).toEqual( await hero.boundingBox() );
		expect( await css( light, 'border-top-left-radius' ) ).toBe( '16px' );
		const angle = () =>
			light.evaluate( ( element ) =>
				window
					.getComputedStyle( element, '::before' )
					.getPropertyValue( '--cf65-ba-angle' )
			);
		const before = await angle();
		await expect.poll( angle ).not.toBe( before );
		await close();
	} );

	test( 'Editor: Rahmen-Animation einschalten und im Block sehen', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Rahmen-Animation Editor',
			status: 'draft',
			content: heroBlock( 'b0rd3r02', {
				minHeight: { desktop: '300px' },
			} ),
		} );

		await admin.editPost( post.id );
		const hero = editor.canvas.locator( '.cf65-b0rd3r02' );
		await editor.selectBlocks( hero );
		await editor.openDocumentSettingsSidebar();
		await page
			.locator( '.interface-complementary-area' )
			.getByRole( 'tab', { name: /^(Block)$/ } )
			.click();
		const sidebar = page.locator( '.cf65-inspector-tabs' );
		await sidebar.getByRole( 'tab', { name: 'Style' } ).click();
		await sidebar
			.getByRole( 'button', { name: 'Rahmen-Animation', exact: true } )
			.click();
		await sidebar
			.getByRole( 'combobox', { name: 'Animation' } )
			.selectOption( 'double' );
		await sidebar
			.getByRole( 'checkbox', { name: 'Gegen den Uhrzeigersinn' } )
			.check();

		await expect(
			hero.locator( '> .cf65-border-anim.is-type-double.is-reverse' )
		).toHaveCount( 1 );
		const block = await page.evaluate( () =>
			window.wp.data.select( 'core/block-editor' ).getSelectedBlock()
		);
		expect( block.isValid ).toBe( true );
		expect( block.attributes.cf65BorderAnimation ).toEqual( {
			type: 'double',
			reverse: true,
		} );
	} );

	test( 'Blob-Maske am Bild', async ( { page, requestUtils } ) => {
		const post = await createPost( requestUtils, {
			title: 'Blob',
			content: `<!-- wp:cf65/image {"uniqueId":"bl0b1m01","url":"${ IMAGE_URL }","styleBlob":"blob-03"} -->
<figure class="wp-block-cf65-image cf65-block cf65-image cf65-bl0b1m01"><img src="${ IMAGE_URL }" alt=""/></figure>
<!-- /wp:cf65/image -->`,
		} );
		const { front, close } = await visit( page, post.id );
		const figure = front.locator( '.cf65-bl0b1m01' );

		await expect( figure ).toHaveClass( /cf65-blob/ );
		expect( await css( figure.locator( 'img' ), 'mask-image' ) ).toMatch(
			/^url\("data:image\/svg\+xml,/
		);
		await close();
	} );

	test( 'Icon: Verlauf und Hintergrundform', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Icon-Verlauf',
			content: [
				iconBlock( 'ic0ngr01', {
					iconGradient: { from: '#ff0000', to: '#0000ff', angle: 90 },
					shapeType: 'circle',
					shapeGradient: { from: '#ffff00', to: '#00ffff' },
				} ),
				iconBlock( 'ic0ngr02', {
					shapeType: 'blob',
					shapeBlob: 'blob-05',
				} ),
			].join( '\n\n' ),
		} );
		const { front, close } = await visit( page, post.id );
		const icon = front.locator( '.cf65-ic0ngr01' );

		await expect( icon ).toHaveClass(
			/has-icon-gradient.*cf65-icon--shape-circle.*has-shape-gradient/
		);
		const gradient = icon.locator( 'linearGradient#cf65-ig-ic0ngr01' );
		await expect( gradient ).toHaveAttribute( 'x1', '0%' );
		await expect( gradient ).toHaveAttribute( 'x2', '100%' );
		// Das Herz ist ein Kontur-Icon: Verlauf auf `stroke`.
		const svg = icon.locator( 'svg.cf65-icon' );
		const paint =
			( await svg.getAttribute( 'stroke' ) ) === 'currentColor'
				? 'stroke'
				: 'fill';
		expect( await css( svg, paint ) ).toBe( 'url("#cf65-ig-ic0ngr01")' );
		const slot = icon.locator( '.cf65-icon-slot' );
		expect( await css( slot, 'border-radius' ) ).toBe( '50%' );
		expect( await css( slot, 'background-image' ) ).toBe(
			'linear-gradient(135deg, rgb(255, 255, 0), rgb(0, 255, 255))'
		);

		expect(
			await css(
				front.locator( '.cf65-ic0ngr02 .cf65-icon-slot' ),
				'mask-image'
			)
		).toMatch( /^url\("data:image\/svg\+xml,/ );
		await close();
	} );

	test( 'Guard: ungültige Formen und Verläufe werden entfernt', async ( {
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Guard Formen',
			content: [
				heroBlock( 'gd1v1d01', {
					cf65Dividers: {
						bottom: [
							{ shape: 'wave', color: '"><script>x</script>' },
						],
						left: [ {} ],
					},
				} ),
				iconBlock( 'gic0n001', {
					shapeType: 'star',
					shapeBlob: '../x',
					iconGradient: { from: '#fff' },
				} ),
			].join( '\n\n' ),
		} );
		const saved = await requestUtils.rest( {
			path: `/wp/v2/posts/${ post.id }`,
			params: { context: 'edit' },
		} );
		expect( saved.content.raw ).toContain(
			'"cf65Dividers":{"bottom":[{"shape":"wave"}]}'
		);
		expect( saved.content.raw ).not.toContain( 'script' );
		expect( saved.content.raw ).not.toContain( 'shapeType' );
		expect( saved.content.raw ).not.toContain( 'shapeBlob' );
		expect( saved.content.raw ).not.toContain( 'iconGradient' );
	} );

	test( 'Editor: Divider hinzufügen und im Block sehen', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Divider Editor',
			status: 'draft',
			content: heroBlock( 'ed1v1d01', {
				minHeight: { desktop: '300px' },
			} ),
		} );

		await admin.editPost( post.id );
		const hero = editor.canvas.locator( '.cf65-ed1v1d01' );
		await editor.selectBlocks( hero );
		await editor.openDocumentSettingsSidebar();
		await page
			.locator( '.interface-complementary-area' )
			.getByRole( 'tab', { name: /^(Block)$/ } )
			.click();
		const sidebar = page.locator( '.cf65-inspector-tabs' );
		await sidebar.getByRole( 'tab', { name: 'Style' } ).click();
		await sidebar.getByRole( 'button', { name: 'Formen am Rand' } ).click();
		await sidebar
			.getByRole( 'button', { name: 'Lage hinzufügen' } )
			.click();
		await sidebar
			.getByRole( 'combobox', { name: 'Form' } )
			.selectOption( 'mountains' );

		await expect( hero ).toHaveClass( /cf65-has-dividers/ );
		await expect(
			hero.locator( '> .cf65-dividers--bottom svg' )
		).toHaveCount( 1 );

		const block = await page.evaluate( () =>
			window.wp.data.select( 'core/block-editor' ).getSelectedBlock()
		);
		expect( block.isValid ).toBe( true );
		expect( block.attributes.cf65Dividers ).toEqual( {
			bottom: [ { height: { desktop: '80px' }, shape: 'mountains' } ],
		} );
	} );
} );
