/**
 * Dynamic Content in Templates:
 * - Quelle „Archiv-Begriff“ (current-term): Felder einer Kategorie aus
 *   WordPress, Term-Meta, ACF und Pods in einem Kategorie-Template, für
 *   Platzhalter, Links und die bedingte Anzeige.
 * - Quelle „Aktueller Beitrag“: Feldliste nach Template-Slug
 *   (`single` → Beiträge, `index` → alle öffentlichen Post-Typen).
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const BASE_URL = process.env.WP_BASE_URL ?? 'http://localhost:8889';

const token = ( provider, field ) =>
	`<span data-cf65-source="current-term" data-cf65-provider="${ provider }" data-cf65-field="${ field }" class="cf65-dynamic">${ field }</span>`;

const termField = ( provider, field ) => ( {
	source: 'current-term',
	provider,
	field,
} );

const text = ( id, content, conditions ) =>
	`<!-- wp:cf65/text ${ JSON.stringify( {
		uniqueId: id,
		content,
		...( conditions ? { cf65Conditions: conditions } : {} ),
	} ) } -->
<p class="wp-block-cf65-text cf65-block cf65-text cf65-${ id }">${ content }</p>
<!-- /wp:cf65/text -->`;

const show = ( ...rules ) => ( { mode: 'show', relation: 'all', rules } );

const fieldRule = ( provider, field, operator, value ) => ( {
	type: 'field',
	field: termField( provider, field ),
	operator,
	...( value === undefined ? {} : { value } ),
} );

const TEMPLATE = [
	text(
		't1e2r3m4',
		[
			token( 'core', 'name' ),
			token( 'core', 'description' ),
			token( 'core', 'count' ),
			token( 'meta', 'cf65_farbe' ),
			token( 'acf', 'cf65_term_text' ),
			token( 'pods', 'cf65pt_text' ),
		].join( ' | ' )
	),
	`<!-- wp:cf65/button ${ JSON.stringify( {
		uniqueId: 't1e2r3b4',
		content: 'Archiv',
		dynamic: { url: termField( 'core', 'link' ) },
	} ) } -->
<div class="wp-block-cf65-button cf65-block cf65-button cf65-t1e2r3b4"><a class="cf65-button__link">Archiv</a></div>
<!-- /wp:cf65/button -->`,
	text(
		't1e2r3c1',
		'ACF-GEFUELLT',
		show( fieldRule( 'acf', 'cf65_term_text', 'notEmpty' ) )
	),
	text(
		't1e2r3c2',
		'FARBE-BLAU',
		show( fieldRule( 'meta', 'cf65_farbe', 'eq', 'blau' ) )
	),
	text(
		't1e2r3c3',
		'PODS-ENTHAELT',
		show( fieldRule( 'pods', 'cf65pt_text', 'contains', 'pods' ) )
	),
].join( '\n\n' );

/**
 * HTML einer Seite als nicht angemeldeter Besucher.
 *
 * @param {Object} playwright Playwright.
 * @param {string} url        URL.
 * @return {Promise<string>} HTML.
 */
const visitorHtml = async ( playwright, url ) => {
	const context = await playwright.request.newContext( {
		baseURL: BASE_URL,
		storageState: { cookies: [], origins: [] },
	} );
	const response = await context.get( url );
	const html = await response.text();
	await context.dispose();
	return html;
};

test.describe( 'Dynamic Content: Archiv-Begriff', () => {
	let template;
	let category;
	let post;

	test.beforeAll( async ( { requestUtils } ) => {
		template = await requestUtils.rest( {
			path: '/wp/v2/templates',
			method: 'POST',
			data: {
				slug: 'category',
				title: 'Kategorie (cf65 Test)',
				content: TEMPLATE,
				status: 'publish',
			},
		} );
		category = await requestUtils.rest( {
			path: '/wp/v2/categories',
			method: 'POST',
			data: {
				name: 'Begriff-Test',
				description: 'Beschreibung <b>fett</b>',
				meta: { cf65_farbe: 'blau' },
				acf: { cf65_term_text: 'ACF am Begriff' },
				cf65pt_text: 'Pods am Begriff',
			},
		} );
		post = await requestUtils.rest( {
			path: '/wp/v2/posts',
			method: 'POST',
			data: {
				title: 'Im Begriff',
				status: 'publish',
				categories: [ category.id ],
				content: text(
					't1e2r3p1',
					`NAME:${ token( 'core', 'name' ) }`
				),
			},
		} );
	} );

	test.afterAll( async ( { requestUtils } ) => {
		if ( post ) {
			await requestUtils.rest( {
				path: `/wp/v2/posts/${ post.id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
		if ( category ) {
			await requestUtils.rest( {
				path: `/wp/v2/categories/${ category.id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
		if ( template ) {
			await requestUtils.rest( {
				path: `/wp/v2/templates/${ template.id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
	} );

	test( 'Feld-Picker bietet Begriff-Felder nur im Template an', async ( {
		requestUtils,
	} ) => {
		const groups = async ( postType ) =>
			(
				await requestUtils.rest( {
					path: '/cf65-blocks/v1/dynamic/fields',
					params: { kind: 'text', postType },
				} )
			).providers.filter( ( group ) => group.source === 'current-term' );

		const inTemplate = await groups( 'wp_template' );
		const names = ( id ) =>
			inTemplate
				.find( ( group ) => group.id === id )
				?.fields.map( ( field ) => field.name ) ?? [];
		expect( names( 'core' ) ).toEqual( [
			'name',
			'description',
			'link',
			'count',
		] );
		expect( names( 'meta' ) ).toContain( 'cf65_farbe' );
		expect( names( 'acf' ) ).toContain( 'cf65_term_text' );
		expect( names( 'pods' ) ).toContain( 'cf65pt_text' );
		expect( inTemplate[ 0 ].sourceLabel ).toBe( 'Archiv-Begriff' );

		expect( await groups( 'post' ) ).toEqual( [] );
	} );

	test( 'Site-Editor: Picker zeigt Begriff-Gruppen', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.visitSiteEditor( {
			postId: template.id,
			postType: 'wp_template',
			canvas: 'edit',
		} );
		await editor.selectBlocks(
			editor.canvas.locator( '.wp-block-cf65-button' )
		);
		await editor.openDocumentSettingsSidebar();
		const select = page.locator( '.cf65-dynamic-control select' ).first();
		await expect( select ).toBeVisible();
		await expect
			.poll( () =>
				select
					.locator( 'optgroup' )
					.evaluateAll( ( nodes ) =>
						nodes.map( ( node ) => node.label )
					)
			)
			.toContain( 'Archiv-Begriff: WordPress' );
		await expect( select ).toHaveValue( 'current-term|core:link' );
	} );

	test( 'Kategorie-Archiv zeigt Werte und wertet Bedingungen aus', async ( {
		browser,
	} ) => {
		const visitor = await browser.newContext( {
			baseURL: BASE_URL,
			storageState: { cookies: [], origins: [] },
		} );
		const page = await visitor.newPage();
		await page.goto( category.link );

		await expect(
			page.locator( '.cf65-t1e2r3m4 .cf65-dynamic' )
		).toHaveText( [
			'Begriff-Test',
			'Beschreibung fett',
			'1',
			'blau',
			'ACF am Begriff',
			'Pods am Begriff',
		] );
		await expect(
			page.locator( '.cf65-t1e2r3b4 .cf65-button__link' )
		).toHaveAttribute( 'href', category.link );
		await expect( page.locator( '.cf65-t1e2r3c1' ) ).toHaveText(
			'ACF-GEFUELLT'
		);
		await expect( page.locator( '.cf65-t1e2r3c2' ) ).toHaveText(
			'FARBE-BLAU'
		);
		await expect( page.locator( '.cf65-t1e2r3c3' ) ).toHaveText(
			'PODS-ENTHAELT'
		);
		await visitor.close();
	} );

	test( 'Ausserhalb von Archiven bleibt der Wert leer', async ( {
		playwright,
	} ) => {
		const html = await visitorHtml( playwright, `/?p=${ post.id }` );
		expect( html ).toContain( 'NAME:' );
		expect( html ).not.toContain( 'NAME:Begriff-Test' );
		expect( html ).not.toContain( '>name<' );
	} );
} );

test.describe( 'Dynamic Content: Beitragsfelder in Templates', () => {
	let template;

	test.beforeAll( async ( { requestUtils } ) => {
		template = await requestUtils.rest( {
			path: '/wp/v2/templates',
			method: 'POST',
			data: {
				slug: 'single',
				title: 'Beitrag (cf65 Test)',
				content: `<!-- wp:cf65/button ${ JSON.stringify( {
					uniqueId: 's1n2g3b4',
					content: 'Webseite',
				} ) } -->
<div class="wp-block-cf65-button cf65-block cf65-button cf65-s1n2g3b4"><a class="cf65-button__link">Webseite</a></div>
<!-- /wp:cf65/button -->`,
				status: 'publish',
			},
		} );
	} );

	test.afterAll( async ( { requestUtils } ) => {
		if ( template ) {
			await requestUtils.rest( {
				path: `/wp/v2/templates/${ template.id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
	} );

	test( 'REST: Template-Slug bestimmt die Beitragsfelder', async ( {
		requestUtils,
	} ) => {
		const postFields = async ( template_ ) => {
			const result = await requestUtils.rest( {
				path: '/cf65-blocks/v1/dynamic/fields',
				params: {
					kind: 'text',
					postType: 'wp_template',
					template: template_,
				},
			} );
			return result.providers
				.filter( ( group ) => group.source === 'current-post' )
				.flatMap( ( group ) =>
					group.fields.map(
						( field ) => `${ group.id }:${ field.name }`
					)
				);
		};

		const single = await postFields( 'single' );
		expect( single ).toEqual(
			expect.arrayContaining( [
				'acf:cf65_text',
				'pods:cf65p_text',
				'meta:cf65_untertitel',
			] )
		);
		// Felder von Kategorien gehören nicht zum Beitrag.
		expect( single ).not.toContain( 'acf:cf65_term_text' );

		// Unbekannter Typ (index): Felder aller öffentlichen Post-Typen.
		const index = await postFields( 'index' );
		expect( index ).toContain( 'acf:cf65_text' );
		expect( index ).not.toContain( 'acf:cf65_term_text' );

		// Seiten-Template: keine Beitragsfelder.
		expect( await postFields( 'page' ) ).not.toContain( 'acf:cf65_text' );
	} );

	test( 'Site-Editor: Picker im Beitrags-Template zeigt ACF und Pods', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.visitSiteEditor( {
			postId: template.id,
			postType: 'wp_template',
			canvas: 'edit',
		} );
		await editor.selectBlocks(
			editor.canvas.locator( '.wp-block-cf65-button' )
		);
		await editor.openDocumentSettingsSidebar();
		const select = page.locator( '.cf65-dynamic-control select' ).first();
		await expect
			.poll( () =>
				select
					.locator( 'option' )
					.evaluateAll( ( nodes ) =>
						nodes.map( ( node ) => node.value )
					)
			)
			.toEqual(
				expect.arrayContaining( [
					'current-post|acf:cf65_webseite',
					'current-post|pods:cf65p_webseite',
				] )
			);
	} );
} );
