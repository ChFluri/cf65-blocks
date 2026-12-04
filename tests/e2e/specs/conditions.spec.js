/**
 * Conditional Display (Phase 3): je Regeltyp ein Test im Frontend (als
 * Besucher bzw. angemeldeter Admin), Query-Loop-Kontext, Core-Blöcke,
 * Guard beim Speichern und das Panel im Editor.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const BASE_URL = process.env.WP_BASE_URL ?? 'http://localhost:8889';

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

/**
 * Absatz (Core) mit Bedingungen.
 *
 * @param {string} text       Text (eindeutig, wird im HTML gesucht).
 * @param {Object} conditions Attribut `cf65Conditions`.
 * @return {string} Markup.
 */
const paragraph = ( text, conditions ) =>
	`<!-- wp:paragraph ${ JSON.stringify( {
		cf65Conditions: conditions,
	} ) } -->
<p>${ text }</p>
<!-- /wp:paragraph -->`;

/**
 * Text (cf65) mit Bedingungen.
 *
 * @param {string} id         uniqueId.
 * @param {string} text       Text.
 * @param {Object} conditions Attribut `cf65Conditions`.
 * @return {string} Markup.
 */
const cf65Text = ( id, text, conditions ) =>
	`<!-- wp:cf65/text ${ JSON.stringify( {
		uniqueId: id,
		content: text,
		cf65Conditions: conditions,
	} ) } -->
<p class="wp-block-cf65-text cf65-block cf65-text cf65-${ id }">${ text }</p>
<!-- /wp:cf65/text -->`;

const show = ( ...rules ) => ( { mode: 'show', relation: 'all', rules } );
const hide = ( ...rules ) => ( { mode: 'hide', relation: 'all', rules } );

/**
 * HTML einer Seite als nicht angemeldeter Besucher.
 *
 * @param {Object} playwright Playwright.
 * @param {string} url        Pfad.
 * @return {Promise<string>} HTML.
 */
const visitorHtml = async ( playwright, url ) => {
	// Leerer storageState: sonst erbt der Kontext die Admin-Session aus der
	// Playwright-Konfiguration.
	const context = await playwright.request.newContext( {
		baseURL: BASE_URL,
		storageState: { cookies: [], origins: [] },
	} );
	const response = await context.get( url );
	const html = await response.text();
	await context.dispose();
	return html;
};

/**
 * HTML einer Seite als angemeldeter Admin.
 *
 * @param {Object} page Seite (mit Admin-Session).
 * @param {string} url  Pfad.
 * @return {Promise<string>} HTML.
 */
const adminHtml = async ( page, url ) => {
	const response = await page.request.get( url );
	return response.text();
};

test.describe( 'Conditional Display', () => {
	test.afterAll( async ( { requestUtils } ) => {
		for ( const { type, id } of created.splice( 0 ) ) {
			await requestUtils.rest( {
				path: `/wp/v2/${ type }/${ id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
	} );

	test( 'Login-Status', async ( { page, playwright, requestUtils } ) => {
		const post = await createPost( requestUtils, {
			title: 'Login',
			content:
				paragraph(
					'NUR-ANGEMELDET',
					show( { type: 'login', state: 'in' } )
				) +
				cf65Text(
					'c0n1l0g1',
					'NUR-GAESTE',
					show( { type: 'login', state: 'out' } )
				),
		} );

		const visitor = await visitorHtml( playwright, `/?p=${ post.id }` );
		expect( visitor ).not.toContain( 'NUR-ANGEMELDET' );
		expect( visitor ).toContain( 'NUR-GAESTE' );

		const admin = await adminHtml( page, `/?p=${ post.id }` );
		expect( admin ).toContain( 'NUR-ANGEMELDET' );
		expect( admin ).not.toContain( 'NUR-GAESTE' );
	} );

	test( 'Rolle und bestimmter Benutzer', async ( {
		page,
		playwright,
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Rolle',
			content:
				paragraph(
					'ROLLE-ADMIN',
					show( { type: 'role', roles: [ 'administrator' ] } )
				) +
				paragraph(
					'ROLLE-ABONNENT',
					show( { type: 'role', roles: [ 'subscriber' ] } )
				) +
				paragraph(
					'BENUTZER-1',
					show( { type: 'user', users: [ 1 ] } )
				),
		} );

		const admin = await adminHtml( page, `/?p=${ post.id }` );
		expect( admin ).toContain( 'ROLLE-ADMIN' );
		expect( admin ).not.toContain( 'ROLLE-ABONNENT' );
		expect( admin ).toContain( 'BENUTZER-1' );

		const visitor = await visitorHtml( playwright, `/?p=${ post.id }` );
		expect( visitor ).not.toContain( 'ROLLE-ADMIN' );
		expect( visitor ).not.toContain( 'BENUTZER-1' );
	} );

	test( 'Zeitraum, Wochentage, Uhrzeit', async ( {
		playwright,
		requestUtils,
	} ) => {
		const allDays = [ 1, 2, 3, 4, 5, 6, 7 ];
		const post = await createPost( requestUtils, {
			title: 'Zeit',
			content:
				paragraph(
					'ZEITRAUM-JETZT',
					show( {
						type: 'date',
						from: '2000-01-01T00:00',
						to: '2100-01-01T00:00',
					} )
				) +
				paragraph(
					'ZEITRAUM-VORBEI',
					show( { type: 'date', to: '2001-01-01T00:00' } )
				) +
				paragraph(
					'ALLE-TAGE',
					show( { type: 'weekday', days: allDays } )
				) +
				paragraph(
					'NIE-AN-TAGEN',
					hide( { type: 'weekday', days: allDays } )
				) +
				paragraph( 'GANZER-TAG', {
					mode: 'show',
					relation: 'any',
					rules: [
						{ type: 'time', from: '00:00', to: '12:00' },
						{ type: 'time', from: '12:00', to: '00:00' },
					],
				} ),
		} );

		const html = await visitorHtml( playwright, `/?p=${ post.id }` );
		expect( html ).toContain( 'ZEITRAUM-JETZT' );
		expect( html ).not.toContain( 'ZEITRAUM-VORBEI' );
		expect( html ).toContain( 'ALLE-TAGE' );
		expect( html ).not.toContain( 'NIE-AN-TAGEN' );
		expect( html ).toContain( 'GANZER-TAG' );
	} );

	test( 'Post-Typ, Beitrags-ID, Begriff, Autor, Template', async ( {
		playwright,
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Beitragsregeln',
			categories: [ 1 ],
		} );
		await requestUtils.rest( {
			path: `/wp/v2/posts/${ post.id }`,
			method: 'POST',
			data: {
				content:
					paragraph(
						'TYP-POST',
						show( { type: 'postType', postTypes: [ 'post' ] } )
					) +
					paragraph(
						'TYP-PAGE',
						show( { type: 'postType', postTypes: [ 'page' ] } )
					) +
					paragraph(
						'EIGENE-ID',
						show( { type: 'postId', ids: [ post.id ] } )
					) +
					paragraph(
						'KATEGORIE-1',
						show( {
							type: 'term',
							taxonomy: 'category',
							terms: [ 1 ],
						} )
					) +
					paragraph(
						'KATEGORIE-FEHLT',
						show( {
							type: 'term',
							taxonomy: 'category',
							terms: [ 999999 ],
						} )
					) +
					paragraph(
						'AUTOR-1',
						show( { type: 'author', authors: [ 1 ] } )
					) +
					paragraph(
						'STANDARD-TEMPLATE',
						show( { type: 'template', templates: [ 'default' ] } )
					),
			},
		} );

		const html = await visitorHtml( playwright, `/?p=${ post.id }` );
		expect( html ).toContain( 'TYP-POST' );
		expect( html ).not.toContain( 'TYP-PAGE' );
		expect( html ).toContain( 'EIGENE-ID' );
		expect( html ).toContain( 'KATEGORIE-1' );
		expect( html ).not.toContain( 'KATEGORIE-FEHLT' );
		expect( html ).toContain( 'AUTOR-1' );
		expect( html ).toContain( 'STANDARD-TEMPLATE' );
	} );

	test( 'Feldwert (Pods)', async ( { playwright, requestUtils } ) => {
		const rule = ( name, operator, value ) => ( {
			type: 'field',
			field: { source: 'current-post', provider: 'pods', field: name },
			operator,
			...( value === undefined ? {} : { value } ),
		} );
		const post = await createPost( requestUtils, {
			title: 'Pods-Feldwerte',
			cf65p_zahl: 42,
			cf65p_text: 'Grüezi Pods',
			cf65p_aktiv: 0,
			cf65p_intern: 'gesetzt',
			content:
				paragraph(
					'PODS-ZAHL-GROESSER',
					show( rule( 'cf65p_zahl', 'gt', '10' ) )
				) +
				paragraph(
					'PODS-ZAHL-KLEINER',
					show( rule( 'cf65p_zahl', 'lt', '10' ) )
				) +
				paragraph(
					'PODS-TEXT-ENTHAELT',
					show( rule( 'cf65p_text', 'contains', 'pods' ) )
				) +
				paragraph(
					'PODS-AKTIV-WAHR',
					show( rule( 'cf65p_aktiv', 'true' ) )
				) +
				paragraph(
					'PODS-AKTIV-FALSCH',
					show( rule( 'cf65p_aktiv', 'false' ) )
				) +
				paragraph(
					'PODS-INTERN-LEER',
					show( rule( 'cf65p_intern', 'empty' ) )
				),
		} );

		const html = await visitorHtml( playwright, `/?p=${ post.id }` );
		expect( html ).toContain( 'PODS-ZAHL-GROESSER' );
		expect( html ).not.toContain( 'PODS-ZAHL-KLEINER' );
		expect( html ).toContain( 'PODS-TEXT-ENTHAELT' );
		expect( html ).not.toContain( 'PODS-AKTIV-WAHR' );
		expect( html ).toContain( 'PODS-AKTIV-FALSCH' );
		// Admin-Feld: für Besucher kein Feld → gilt als leer.
		expect( html ).toContain( 'PODS-INTERN-LEER' );
	} );

	test( 'Feldwert (ACF, Post-Meta)', async ( {
		playwright,
		requestUtils,
	} ) => {
		const field = ( provider, name ) => ( {
			source: 'current-post',
			provider,
			field: name,
		} );
		const rule = ( provider, name, operator, value ) => ( {
			type: 'field',
			field: field( provider, name ),
			operator,
			...( value === undefined ? {} : { value } ),
		} );
		const post = await createPost( requestUtils, {
			title: 'Feldwerte',
			meta: { cf65_untertitel: 'Untertitel' },
			acf: { cf65_zahl: 42, cf65_text: 'Grüezi Welt', cf65_aktiv: 1 },
			content:
				paragraph(
					'ZAHL-GROESSER',
					show( rule( 'acf', 'cf65_zahl', 'gt', '10' ) )
				) +
				paragraph(
					'ZAHL-KLEINER',
					show( rule( 'acf', 'cf65_zahl', 'lt', '10' ) )
				) +
				paragraph(
					'TEXT-ENTHAELT',
					show( rule( 'acf', 'cf65_text', 'contains', 'welt' ) )
				) +
				paragraph(
					'AKTIV-WAHR',
					show( rule( 'acf', 'cf65_aktiv', 'true' ) )
				) +
				paragraph(
					'META-GESETZT',
					show( rule( 'meta', 'cf65_untertitel', 'notEmpty' ) )
				) +
				paragraph(
					'GEHEIM-LEER',
					show( rule( 'meta', '_cf65_geheim', 'empty' ) )
				),
		} );

		const html = await visitorHtml( playwright, `/?p=${ post.id }` );
		expect( html ).toContain( 'ZAHL-GROESSER' );
		expect( html ).not.toContain( 'ZAHL-KLEINER' );
		expect( html ).toContain( 'TEXT-ENTHAELT' );
		expect( html ).toContain( 'AKTIV-WAHR' );
		expect( html ).toContain( 'META-GESETZT' );
		// Geschützte Meta ist kein Feld des Providers → gilt als leer.
		expect( html ).toContain( 'GEHEIM-LEER' );
	} );

	test( 'Eigene Bedingungen, nicht registrierte blenden aus', async ( {
		playwright,
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Eigene',
			content:
				paragraph(
					'EIGENE-IMMER',
					show( { type: 'custom', id: 'cf65-test/immer' } )
				) +
				paragraph(
					'EIGENE-NIE',
					show( { type: 'custom', id: 'cf65-test/nie' } )
				) +
				paragraph(
					'EIGENE-FEHLT',
					hide( { type: 'custom', id: 'cf65-test/gibtsnicht' } )
				),
		} );

		const html = await visitorHtml( playwright, `/?p=${ post.id }` );
		expect( html ).toContain( 'EIGENE-IMMER' );
		expect( html ).not.toContain( 'EIGENE-NIE' );
		expect( html ).not.toContain( 'EIGENE-FEHLT' );
	} );

	test( 'Innere Blöcke ausgeblendeter Blöcke erscheinen nicht', async ( {
		playwright,
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Verschachtelt',
			content: `<!-- wp:group ${ JSON.stringify( {
				className: 'cf65-probe-gruppe',
				cf65Conditions: show( { type: 'login', state: 'in' } ),
			} ) } -->
<div class="wp-block-group cf65-probe-gruppe"><!-- wp:paragraph -->
<p>INNEN-GEHEIM</p>
<!-- /wp:paragraph --></div>
<!-- /wp:group -->`,
		} );

		const html = await visitorHtml( playwright, `/?p=${ post.id }` );
		expect( html ).not.toContain( 'INNEN-GEHEIM' );
		expect( html ).not.toContain( 'cf65-probe-gruppe' );
	} );

	test( 'Query Loop: Bedingung je Eintrag', async ( {
		playwright,
		requestUtils,
	} ) => {
		const target = await createPost( requestUtils, {
			title: 'Ziel-Eintrag',
		} );
		await createPost( requestUtils, { title: 'Anderer Eintrag' } );
		const loop = await createPost(
			requestUtils,
			{
				title: 'Liste',
				content: `<!-- wp:query {"queryId":3,"query":{"perPage":10,"pages":0,"offset":0,"postType":"post","order":"desc","orderBy":"date","inherit":false}} -->
<div class="wp-block-query"><!-- wp:post-template -->
${ paragraph(
	'TREFFER-IM-LOOP',
	show( { type: 'postId', ids: [ target.id ] } )
) }
<!-- /wp:post-template --></div>
<!-- /wp:query -->`,
			},
			'pages'
		);

		const html = await visitorHtml( playwright, `/?page_id=${ loop.id }` );
		expect( html.split( 'TREFFER-IM-LOOP' ).length - 1 ).toBe( 1 );
	} );

	test( 'Guard bereinigt Bedingungen beim Speichern', async ( {
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Guard Bedingungen',
			status: 'draft',
			content: paragraph( 'X', {
				mode: 'hide',
				rules: [
					{ type: 'login', state: 'in', evil: '<script>' },
					{ type: 'role', roles: 'administrator' },
				],
			} ),
		} );
		const saved = await requestUtils.rest( {
			path: `/wp/v2/posts/${ post.id }`,
			params: { context: 'edit' },
		} );
		expect( saved.content.raw ).toContain(
			'{"cf65Conditions":{"mode":"hide","relation":"all","rules":[{"type":"login","state":"in"}]}}'
		);
		expect( saved.content.raw ).not.toContain( 'evil' );
	} );

	test( 'Panel im Tab „Erweitert“, Bedingungen bleiben nach dem Speichern', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		const post = await createPost( requestUtils, {
			title: 'Bedingungen Editor',
			status: 'draft',
			content: cf65Text(
				'c0n2e3d4',
				'Text mit Bedingung',
				show( { type: 'login', state: 'in' } )
			),
		} );

		await admin.editPost( post.id );
		const block = editor.canvas.locator( '.cf65-c0n2e3d4' );
		await expect( block ).toHaveClass( /cf65-has-conditions/ );
		await block.click();
		await editor.openDocumentSettingsSidebar();
		await page
			.locator( '.interface-complementary-area' )
			.getByRole( 'tab', { name: /^(Block)$/ } )
			.click();
		const sidebar = page.locator( '.cf65-inspector-tabs' );
		await sidebar.getByRole( 'tab', { name: 'Erweitert' } ).click();
		await expect(
			sidebar.getByRole( 'button', { name: 'Bedingte Anzeige' } )
		).toBeVisible();
		await expect( sidebar.getByLabel( 'Modus' ) ).toHaveValue( 'show' );

		await sidebar.getByLabel( 'Modus' ).selectOption( 'hide' );
		await editor.saveDraft();
		await page.reload();

		const attributes = await page.evaluate(
			() =>
				window.wp.data.select( 'core/block-editor' ).getBlocks()[ 0 ]
					.attributes.cf65Conditions
		);
		expect( attributes ).toEqual( {
			mode: 'hide',
			relation: 'all',
			rules: [ { type: 'login', state: 'in' } ],
		} );
		const valid = await page.evaluate( () =>
			window.wp.data
				.select( 'core/block-editor' )
				.getBlocks()
				.every( ( item ) => item.isValid )
		);
		expect( valid ).toBe( true );
	} );

	test( 'Core-Block: Panel in den Block-Einstellungen', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'core/paragraph',
			attributes: { content: 'Core mit Bedingung' },
		} );
		await editor.openDocumentSettingsSidebar();
		const panel = page
			.locator( '.interface-complementary-area' )
			.getByRole( 'button', { name: 'Bedingte Anzeige' } );
		await expect( panel ).toBeVisible();
		await panel.click();
		await page
			.locator( '.interface-complementary-area' )
			.getByRole( 'button', { name: 'Regel hinzufügen' } )
			.click();

		const attributes = await page.evaluate(
			() =>
				window.wp.data.select( 'core/block-editor' ).getBlocks()[ 0 ]
					.attributes.cf65Conditions
		);
		expect( attributes ).toEqual( {
			mode: 'show',
			relation: 'all',
			rules: [ { type: 'login', state: 'in' } ],
		} );
	} );
} );
