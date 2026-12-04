/**
 * Dynamic Content, Durchstich (Phase 2.1): Bild-URL und Button-Link aus dem
 * aktuellen Beitrag – im Frontend, im Query Loop, in der Editor-Vorschau –
 * sowie Rechte der REST-Routen und Guard für Bindungen.
 */
const { writeFileSync } = require( 'node:fs' );
const { tmpdir } = require( 'node:os' );
const { join } = require( 'node:path' );

const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const BASE_URL = process.env.WP_BASE_URL ?? 'http://localhost:8889';

// 1×1-PNG für den Upload als Beitragsbild.
const PNG =
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const binding = ( field ) => ( {
	url: { source: 'current-post', provider: 'core', field },
} );

const buttonMarkup = ( id, extra = {} ) => {
	const attrs = JSON.stringify( {
		uniqueId: id,
		content: 'Weiterlesen',
		...extra,
		dynamic: binding( 'permalink' ),
	} );
	return `<!-- wp:cf65/button ${ attrs } -->
<div class="wp-block-cf65-button cf65-block cf65-button cf65-${ id }"><a class="cf65-button__link">Weiterlesen</a></div>
<!-- /wp:cf65/button -->`;
};

const imageMarkup = ( id ) =>
	`<!-- wp:cf65/image ${ JSON.stringify( {
		uniqueId: id,
		dynamic: binding( 'featured_image' ),
	} ) } -->
<figure class="wp-block-cf65-image cf65-block cf65-image cf65-${ id }"><img alt=""/></figure>
<!-- /wp:cf65/image -->`;

// Nur selbst angelegte Inhalte aufräumen: andere Specs und der
// Benchmark-Schritt der CI nutzen ihre Beiträge weiter.
const created = [];

/**
 * @param {Object} requestUtils Request-Utils.
 * @param {Object} data         Beitragsdaten.
 * @param {string} [type]       REST-Basis (`posts` oder `pages`).
 * @return {Promise<Object>} Beitrag.
 */
const createPost = async ( requestUtils, data, type = 'posts' ) => {
	const post = await requestUtils.rest( {
		path: `/wp/v2/${ type }`,
		method: 'POST',
		data: { status: 'publish', ...data },
	} );
	created.push( { type, id: post.id } );
	return post;
};

test.describe( 'Dynamic Content', () => {
	let media;

	test.beforeAll( async ( { requestUtils } ) => {
		const file = join( tmpdir(), 'cf65-dynamic.png' );
		writeFileSync( file, Buffer.from( PNG, 'base64' ) );
		media = await requestUtils.uploadMedia( file );
	} );

	test.afterAll( async ( { requestUtils } ) => {
		for ( const { type, id } of created.splice( 0 ) ) {
			await requestUtils.rest( {
				path: `/wp/v2/${ type }/${ id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
		if ( media ) {
			await requestUtils.deleteMedia( media.id );
		}
	} );

	test( 'Button verlinkt auf den aktuellen Beitrag', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Button dynamisch',
			content: buttonMarkup( 'd1n2b3t4', { opensInNewTab: true } ),
		} );

		await page.goto( `/?p=${ post.id }` );
		const link = page.locator( '.cf65-button__link' );
		await expect( link ).toHaveAttribute( 'href', post.link );
		await expect( link ).toHaveAttribute( 'target', '_blank' );
		await expect( link ).toHaveAttribute( 'rel', 'noopener' );
	} );

	test( 'Bild zeigt das Beitragsbild, ohne Beitragsbild fehlt es', async ( {
		page,
		requestUtils,
	} ) => {
		const withImage = await createPost( requestUtils, {
			title: 'Mit Beitragsbild',
			content: imageMarkup( 'd1n2i3m4' ),
			featured_media: media.id,
		} );
		const withoutImage = await createPost( requestUtils, {
			title: 'Ohne Beitragsbild',
			content: imageMarkup( 'd5n6i7m8' ),
		} );

		await page.goto( `/?p=${ withImage.id }` );
		const img = page.locator( '.cf65-image img' );
		await expect( img ).toHaveAttribute( 'src', media.source_url );
		await expect( img ).toHaveClass(
			new RegExp( `(^|\\s)wp-image-${ media.id }(\\s|$)` )
		);

		await page.goto( `/?p=${ withoutImage.id }` );
		await expect(
			page.getByText( 'Ohne Beitragsbild' ).first()
		).toBeVisible();
		await expect( page.locator( '.cf65-image' ) ).toHaveCount( 0 );
	} );

	test( 'Query Loop: jeder Eintrag verlinkt auf sich selbst', async ( {
		page,
		requestUtils,
	} ) => {
		const first = await createPost( requestUtils, { title: 'Eintrag A' } );
		const second = await createPost( requestUtils, { title: 'Eintrag B' } );
		const loop = await createPost(
			requestUtils,
			{
				title: 'Liste',
				content: `<!-- wp:query {"queryId":1,"query":{"perPage":10,"pages":0,"offset":0,"postType":"post","order":"desc","orderBy":"date","inherit":false}} -->
<div class="wp-block-query"><!-- wp:post-template -->
<!-- wp:post-title /-->
${ buttonMarkup( 'l0o0p0b1' ) }
<!-- /wp:post-template --></div>
<!-- /wp:query -->`,
			},
			'pages'
		);

		await page.goto( `/?page_id=${ loop.id }` );
		const hrefs = await page
			.locator( '.wp-block-post .cf65-button__link' )
			.evaluateAll( ( links ) =>
				links.map( ( link ) => link.getAttribute( 'href' ) )
			);
		expect( hrefs ).toEqual(
			expect.arrayContaining( [ first.link, second.link ] )
		);
		expect( new Set( hrefs ).size ).toBe( hrefs.length );
	} );

	test( 'Editor-Vorschau zeigt das Beitragsbild', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Vorschau',
			status: 'draft',
			content: imageMarkup( 'p1r2e3v4' ),
			featured_media: media.id,
		} );

		await admin.editPost( post.id );
		await expect(
			editor.canvas.locator( '.cf65-image img' )
		).toHaveAttribute( 'src', media.source_url );

		const valid = await page.evaluate( () =>
			window.wp.data
				.select( 'core/block-editor' )
				.getBlocks()
				.every( ( block ) => block.isValid )
		);
		expect( valid ).toBe( true );
	} );

	test( 'REST-Routen nur für angemeldete Redakteure', async ( {
		playwright,
	} ) => {
		const anonymous = await playwright.request.newContext( {
			baseURL: BASE_URL,
		} );
		const fields = await anonymous.get(
			'/?rest_route=/cf65-blocks/v1/dynamic/fields&kind=image'
		);
		expect( fields.status() ).toBe( 401 );
		const preview = await anonymous.post(
			'/?rest_route=/cf65-blocks/v1/dynamic/preview',
			{
				data: {
					kind: 'link',
					postId: 1,
					bindings: { value: binding( 'permalink' ).url },
				},
			}
		);
		expect( preview.status() ).toBe( 401 );
		await anonymous.dispose();
	} );

	test( 'Feldliste und Vorschau für Redakteure', async ( {
		requestUtils,
	} ) => {
		const fields = await requestUtils.rest( {
			path: '/cf65-blocks/v1/dynamic/fields',
			params: { kind: 'link', postType: 'post' },
		} );
		expect( fields.providers ).toContainEqual(
			expect.objectContaining( {
				id: 'core',
				fields: [
					{
						name: 'permalink',
						label: 'Link zum Beitrag',
						type: 'url',
					},
				],
			} )
		);

		const post = await createPost( requestUtils, { title: 'REST' } );
		const preview = await requestUtils.rest( {
			path: '/cf65-blocks/v1/dynamic/preview',
			method: 'POST',
			data: {
				kind: 'link',
				postId: post.id,
				bindings: {
					value: binding( 'permalink' ).url,
					kaputt: { source: '<x>' },
				},
			},
		} );
		expect( preview.values.value ).toBe( post.link );
		expect( preview.values.kaputt ).toBeNull();
	} );

	test( 'Guard entfernt ungültige Bindungen beim Speichern', async ( {
		requestUtils,
	} ) => {
		const content = `<!-- wp:cf65/button {"uniqueId":"g1u2a3r4","content":"X","dynamic":{"url":{"source":"current-post","provider":"core","field":"permalink","evil":"1"},"content":{"source":"current-post","provider":"core","field":"title"},"href":{"source":"javascript:"}}} -->
<div class="wp-block-cf65-button cf65-block cf65-button cf65-g1u2a3r4"><a class="cf65-button__link">X</a></div>
<!-- /wp:cf65/button -->`;
		const post = await createPost( requestUtils, {
			title: 'Guard',
			status: 'draft',
			content,
		} );
		const saved = await requestUtils.rest( {
			path: `/wp/v2/posts/${ post.id }`,
			params: { context: 'edit' },
		} );
		const attrs = JSON.parse(
			saved.content.raw.match( /<!-- wp:cf65\/button (\{.*?\}) -->/ )[ 1 ]
		);
		expect( attrs.dynamic ).toEqual( binding( 'permalink' ) );
	} );
} );

/**
 * Inline-Platzhalter (Phase 2.2) im Speicherformat des Editors.
 *
 * @param {string} field Feld des Core-Providers.
 * @param {string} inner Platzhaltertext (HTML).
 * @return {string} HTML.
 */
const token = ( field, inner ) =>
	`<span data-cf65-source="current-post" data-cf65-provider="core" data-cf65-field="${ field }" class="cf65-dynamic">${ inner }</span>`;

/**
 * @param {string} name    Blockname ohne Präfix (`heading`, `text`).
 * @param {string} id      uniqueId.
 * @param {string} content RichText-Inhalt.
 * @return {string} Block-Markup.
 */
const richBlock = ( name, id, content ) => {
	const tag = name === 'heading' ? 'h2' : 'p';
	return `<!-- wp:cf65/${ name } ${ JSON.stringify( {
		uniqueId: id,
		content,
	} ) } -->
<${ tag } class="wp-block-cf65-${ name } cf65-block cf65-${ name } cf65-${ id }">${ content }</${ tag }>
<!-- /wp:cf65/${ name } -->`;
};

test.describe( 'Dynamic Content inline', () => {
	test.afterAll( async ( { requestUtils } ) => {
		for ( const { type, id } of created.splice( 0 ) ) {
			await requestUtils.rest( {
				path: `/wp/v2/${ type }/${ id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
	} );

	test( 'Platzhalter zeigen Werte des Beitrags, escaped', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Tom & <b>Jerry</b>',
			content: [
				richBlock(
					'heading',
					'i1n2l3h4',
					`Neu: ${ token( 'title', '<strong>Titel</strong>' ) }`
				),
				richBlock(
					'text',
					'i1n2l3t4',
					`Am ${ token( 'date', 'Datum' ) } – ${ token(
						'post_password',
						'Geheim'
					) }`
				),
				`<!-- wp:paragraph --><p class="core">${ token(
					'title',
					'Bleibt'
				) }</p><!-- /wp:paragraph -->`,
			].join( '\n\n' ),
		} );

		await page.goto( post.link );
		const title = page.locator( '.cf65-heading .cf65-dynamic' );
		await expect( title ).toHaveText( 'Tom & Jerry' );
		await expect( title.locator( 'b, strong' ) ).toHaveCount( 0 );

		const tokens = page.locator( '.cf65-text .cf65-dynamic' );
		await expect( tokens.nth( 0 ) ).toHaveText( /\d{4}/ );
		await expect( tokens.nth( 1 ) ).toHaveText( '' );

		// Nur Blöcke mit supports.cf65.inlineDynamic werden ersetzt.
		await expect( page.locator( 'p.core .cf65-dynamic' ) ).toHaveText(
			'Bleibt'
		);
	} );

	test( 'Query Loop: jeder Eintrag zeigt seinen Titel', async ( {
		page,
		requestUtils,
	} ) => {
		const first = await createPost( requestUtils, { title: 'Eintrag C' } );
		const second = await createPost( requestUtils, { title: 'Eintrag D' } );
		const loop = await createPost(
			requestUtils,
			{
				title: 'Titelliste',
				content: `<!-- wp:query {"queryId":2,"query":{"perPage":10,"pages":0,"offset":0,"postType":"post","order":"desc","orderBy":"date","inherit":false}} -->
<div class="wp-block-query"><!-- wp:post-template -->
${ richBlock( 'heading', 'l0o0p0h1', `» ${ token( 'title', 'Titel' ) }` ) }
<!-- /wp:post-template --></div>
<!-- /wp:query -->`,
			},
			'pages'
		);

		await page.goto( loop.link );
		const titles = await page
			.locator( '.wp-block-post .cf65-heading .cf65-dynamic' )
			.allTextContents();
		expect( titles ).toEqual(
			expect.arrayContaining( [
				first.title.rendered,
				second.title.rendered,
			] )
		);
		expect( titles ).not.toContain( 'Titel' );
	} );

	test( 'Editor: Popover zeigt die Vorschau, Block bleibt gültig', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Vorschau-Titel',
			status: 'draft',
			content: richBlock(
				'text',
				'p0p0v3r1',
				`Hallo ${ token( 'title', 'Titel' ) }!`
			),
		} );

		await admin.editPost( post.id );
		await editor.canvas.locator( '.cf65-text .cf65-dynamic' ).click();
		await expect(
			page.locator( '.cf65-dynamic-popover__preview' )
		).toContainText( 'Vorschau-Titel' );

		const valid = await page.evaluate( () =>
			window.wp.data
				.select( 'core/block-editor' )
				.getBlocks()
				.every( ( block ) => block.isValid )
		);
		expect( valid ).toBe( true );
	} );
} );

test.describe( 'Dynamic Content: ACF und Post-Meta', () => {
	let media;

	const tokenOf = ( provider, field ) =>
		`<span data-cf65-source="current-post" data-cf65-provider="${ provider }" data-cf65-field="${ field }" class="cf65-dynamic">${ field }</span>`;

	const bound = ( provider, field ) => ( {
		url: { source: 'current-post', provider, field },
	} );

	test.beforeAll( async ( { requestUtils } ) => {
		const file = join( tmpdir(), 'cf65-acf.png' );
		writeFileSync( file, Buffer.from( PNG, 'base64' ) );
		media = await requestUtils.uploadMedia( file );
	} );

	test.afterAll( async ( { requestUtils } ) => {
		for ( const { type, id } of created.splice( 0 ) ) {
			await requestUtils.rest( {
				path: `/wp/v2/${ type }/${ id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
		if ( media ) {
			await requestUtils.deleteMedia( media.id );
		}
	} );

	test( 'Feldliste enthält ACF und öffentliche Meta, keine geschützte', async ( {
		requestUtils,
	} ) => {
		const text = await requestUtils.rest( {
			path: '/cf65-blocks/v1/dynamic/fields',
			params: { kind: 'text', postType: 'post' },
		} );
		const names = ( id ) =>
			(
				text.providers.find( ( group ) => group.id === id )?.fields ??
				[]
			).map( ( field ) => field.name );
		expect( names( 'acf' ) ).toEqual(
			expect.arrayContaining( [
				'cf65_text',
				'cf65_zahl',
				'cf65_datum',
				'cf65_verwandt',
				'cf65_aktiv',
				'cf65_webseite',
			] )
		);
		expect( names( 'acf' ) ).not.toContain( 'cf65_bild' );
		expect( names( 'meta' ) ).toContain( 'cf65_untertitel' );
		expect( names( 'meta' ) ).not.toContain( '_cf65_geheim' );

		const image = await requestUtils.rest( {
			path: '/cf65-blocks/v1/dynamic/fields',
			params: { kind: 'image', postType: 'post' },
		} );
		expect(
			image.providers
				.find( ( group ) => group.id === 'acf' )
				?.fields.map( ( field ) => field.name )
		).toEqual( [ 'cf65_bild' ] );
	} );

	test( 'ACF- und Meta-Werte im Frontend', async ( {
		browser,
		page: adminPage,
		requestUtils,
	} ) => {
		const visible = await createPost( requestUtils, {
			title: 'Verwandt öffentlich',
		} );
		const draft = await createPost( requestUtils, {
			title: 'Verwandt Entwurf',
			status: 'draft',
		} );
		const content = [
			richBlock(
				'text',
				'a1c2f3t4',
				[
					tokenOf( 'acf', 'cf65_text' ),
					tokenOf( 'acf', 'cf65_zahl' ),
					tokenOf( 'acf', 'cf65_datum' ),
					tokenOf( 'acf', 'cf65_verwandt' ),
					tokenOf( 'acf', 'cf65_aktiv' ),
					tokenOf( 'meta', 'cf65_untertitel' ),
					tokenOf( 'meta', '_cf65_geheim' ),
				].join( ' | ' )
			),
			`<!-- wp:cf65/image ${ JSON.stringify( {
				uniqueId: 'a1c2f3i4',
				dynamic: bound( 'acf', 'cf65_bild' ),
			} ) } -->
<figure class="wp-block-cf65-image cf65-block cf65-image cf65-a1c2f3i4"><img alt=""/></figure>
<!-- /wp:cf65/image -->`,
			`<!-- wp:cf65/button ${ JSON.stringify( {
				uniqueId: 'a1c2f3b4',
				content: 'Link',
				dynamic: bound( 'acf', 'cf65_link' ),
			} ) } -->
<div class="wp-block-cf65-button cf65-block cf65-button cf65-a1c2f3b4"><a class="cf65-button__link">Link</a></div>
<!-- /wp:cf65/button -->`,
			`<!-- wp:cf65/button ${ JSON.stringify( {
				uniqueId: 'a1c2f3b5',
				content: 'Webseite',
				dynamic: bound( 'acf', 'cf65_webseite' ),
			} ) } -->
<div class="wp-block-cf65-button cf65-block cf65-button cf65-a1c2f3b5"><a class="cf65-button__link">Webseite</a></div>
<!-- /wp:cf65/button -->`,
		].join( '\n\n' );

		const post = await createPost( requestUtils, {
			title: 'ACF-Beitrag',
			content,
			meta: {
				cf65_untertitel: 'Meta-Untertitel',
				_cf65_geheim: 'geheim',
			},
			acf: {
				cf65_text: 'Hallo ACF',
				cf65_zahl: 42,
				cf65_datum: '20261231',
				cf65_webseite: 'https://example.org/acf',
				cf65_link: {
					title: 'Link',
					url: 'https://example.org/link',
					target: '',
				},
				cf65_bild: media.id,
				cf65_verwandt: [ visible.id, draft.id ],
				cf65_aktiv: true,
			},
		} );

		// Besucher (nicht angemeldet): der verknüpfte Entwurf bleibt verborgen.
		const visitor = await browser.newContext( {
			baseURL: BASE_URL,
			storageState: { cookies: [], origins: [] },
		} );
		const page = await visitor.newPage();
		await page.goto( post.link );
		await expect( page.locator( '.cf65-text .cf65-dynamic' ) ).toHaveText( [
			'Hallo ACF',
			'42',
			'31.12.2026',
			'Verwandt öffentlich',
			'Ja',
			'Meta-Untertitel',
			'',
		] );
		await expect( page.locator( '.cf65-image img' ) ).toHaveAttribute(
			'src',
			media.source_url
		);
		const links = page.locator( '.cf65-button__link' );
		await expect( links.nth( 0 ) ).toHaveAttribute(
			'href',
			'https://example.org/link'
		);
		await expect( links.nth( 1 ) ).toHaveAttribute(
			'href',
			'https://example.org/acf'
		);
		await visitor.close();

		// Wer den Entwurf bearbeiten darf, sieht ihn.
		await adminPage.goto( post.link );
		await expect(
			adminPage.locator( '.cf65-text .cf65-dynamic' ).nth( 3 )
		).toHaveText( 'Verwandt öffentlich, Verwandt Entwurf' );
	} );
} );

test.describe( 'Dynamic Content: Pods', () => {
	let media;

	const tokenOf = ( field ) =>
		`<span data-cf65-source="current-post" data-cf65-provider="pods" data-cf65-field="${ field }" class="cf65-dynamic">${ field }</span>`;

	const bound = ( field ) => ( {
		url: { source: 'current-post', provider: 'pods', field },
	} );

	test.beforeAll( async ( { requestUtils } ) => {
		const file = join( tmpdir(), 'cf65-pods.png' );
		writeFileSync( file, Buffer.from( PNG, 'base64' ) );
		media = await requestUtils.uploadMedia( file );
	} );

	test.afterAll( async ( { requestUtils } ) => {
		for ( const { type, id } of created.splice( 0 ) ) {
			await requestUtils.rest( {
				path: `/wp/v2/${ type }/${ id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
		if ( media ) {
			await requestUtils.deleteMedia( media.id );
		}
	} );

	test( 'Feldliste enthält Pods-Felder je Ausgabetyp', async ( {
		requestUtils,
	} ) => {
		const names = async ( kind ) => {
			const result = await requestUtils.rest( {
				path: '/cf65-blocks/v1/dynamic/fields',
				params: { kind, postType: 'post' },
			} );
			return (
				result.providers.find( ( group ) => group.id === 'pods' )
					?.fields ?? []
			).map( ( field ) => field.name );
		};
		expect( await names( 'text' ) ).toEqual(
			expect.arrayContaining( [
				'cf65p_text',
				'cf65p_zahl',
				'cf65p_aktiv',
				'cf65p_verwandt',
			] )
		);
		expect( await names( 'text' ) ).not.toContain( 'cf65p_bild' );
		expect( await names( 'image' ) ).toEqual( [ 'cf65p_bild' ] );
	} );

	test( 'Pods-Werte im Frontend, Relationen und Zugriffsrechte', async ( {
		browser,
		page: adminPage,
		requestUtils,
	} ) => {
		const visible = await createPost( requestUtils, {
			title: 'Pods öffentlich',
		} );
		const draft = await createPost( requestUtils, {
			title: 'Pods Entwurf',
			status: 'draft',
		} );
		const content = [
			richBlock(
				'text',
				'b1d2f3t4',
				[
					tokenOf( 'cf65p_text' ),
					tokenOf( 'cf65p_zahl' ),
					tokenOf( 'cf65p_aktiv' ),
					tokenOf( 'cf65p_verwandt' ),
					tokenOf( 'cf65p_intern' ),
				].join( ' | ' )
			),
			`<!-- wp:cf65/image ${ JSON.stringify( {
				uniqueId: 'b1d2f3i4',
				dynamic: bound( 'cf65p_bild' ),
			} ) } -->
<figure class="wp-block-cf65-image cf65-block cf65-image cf65-b1d2f3i4"><img alt=""/></figure>
<!-- /wp:cf65/image -->`,
			`<!-- wp:cf65/button ${ JSON.stringify( {
				uniqueId: 'b1d2f3b4',
				content: 'Webseite',
				dynamic: bound( 'cf65p_webseite' ),
			} ) } -->
<div class="wp-block-cf65-button cf65-block cf65-button cf65-b1d2f3b4"><a class="cf65-button__link">Webseite</a></div>
<!-- /wp:cf65/button -->`,
		].join( '\n\n' );

		const post = await createPost( requestUtils, {
			title: 'Pods-Beitrag',
			content,
			cf65p_text: 'Hallo Pods',
			cf65p_zahl: 42,
			cf65p_aktiv: 1,
			cf65p_webseite: 'https://example.org/pods',
			cf65p_bild: media.id,
			cf65p_verwandt: [ visible.id, draft.id ],
			cf65p_intern: 'Nur Admins',
		} );

		// Besucher: Entwurf und Admin-Feld bleiben verborgen.
		const visitor = await browser.newContext( {
			baseURL: BASE_URL,
			storageState: { cookies: [], origins: [] },
		} );
		const page = await visitor.newPage();
		await page.goto( post.link );
		await expect( page.locator( '.cf65-text .cf65-dynamic' ) ).toHaveText( [
			'Hallo Pods',
			'42',
			'Ja',
			'Pods öffentlich',
			'',
		] );
		await expect( page.locator( '.cf65-image img' ) ).toHaveAttribute(
			'src',
			media.source_url
		);
		await expect( page.locator( '.cf65-button__link' ) ).toHaveAttribute(
			'href',
			'https://example.org/pods'
		);
		await visitor.close();

		// Admin sieht das Admin-Feld. Verknüpfte Entwürfe liefert Pods
		// selbst nie (nur veröffentlichte), anders als ACF.
		await adminPage.goto( post.link );
		const values = adminPage.locator( '.cf65-text .cf65-dynamic' );
		await expect( values.nth( 3 ) ).toHaveText( 'Pods öffentlich' );
		await expect( values.nth( 4 ) ).toHaveText( 'Nur Admins' );
	} );
} );
