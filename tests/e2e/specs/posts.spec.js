/**
 * Phase 6: Posts-Block (cf65/posts) mit festen Layouts, Item-Template und
 * Seitenzahlen.
 *
 * Die Beiträge liegen in einer eigenen Kategorie, der Block filtert darauf
 * – so stören andere Tests nicht. Geprüft wird als Besucher.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const BASE_URL = process.env.WP_BASE_URL ?? 'http://localhost:8889';

const postsBlock = ( attrs, inner = '' ) =>
	inner
		? `<!-- wp:cf65/posts ${ JSON.stringify(
				attrs
			) } -->\n${ inner }\n<!-- /wp:cf65/posts -->`
		: `<!-- wp:cf65/posts ${ JSON.stringify( attrs ) } /-->`;

const TITLE_TOKEN =
	'<span data-cf65-source="current-post" data-cf65-provider="core" data-cf65-field="title" class="cf65-dynamic">Titel</span>';

const heading = ( id, content ) =>
	`<!-- wp:cf65/heading ${ JSON.stringify( {
		uniqueId: id,
		level: 3,
		content,
	} ) } -->\n<h3 class="wp-block-cf65-heading cf65-block cf65-heading cf65-${ id }">${ content }</h3>\n<!-- /wp:cf65/heading -->`;

async function visitor( page ) {
	const context = await page
		.context()
		.browser()
		.newContext( {
			baseURL: BASE_URL,
			viewport: { width: 1280, height: 900 },
			storageState: { cookies: [], origins: [] },
		} );
	return { front: await context.newPage(), close: () => context.close() };
}

test.describe( 'Posts-Block', () => {
	let category;
	let host;
	const ids = {};

	test.beforeAll( async ( { requestUtils } ) => {
		category = await requestUtils.rest( {
			path: '/wp/v2/categories',
			method: 'POST',
			data: { name: `cf65 E2E ${ Date.now() }` },
		} );
		const create = ( title, extra = {} ) =>
			requestUtils.rest( {
				path: '/wp/v2/posts',
				method: 'POST',
				data: {
					title,
					content: `<p>Inhalt von ${ title } mit einigen Wörtern.</p>`,
					status: 'publish',
					categories: [ category.id ],
					...extra,
				},
			} );
		// Feste Daten: Sortierung nach Datum eindeutig.
		for ( const [ index, letter ] of [
			'A',
			'B',
			'C',
			'D',
			'E',
		].entries() ) {
			ids[ letter ] = (
				await create( `Beitrag ${ letter }`, {
					date: `2026-01-0${ index + 1 }T10:00:00`,
				} )
			).id;
		}
		ids.private = (
			await create( 'Beitrag Privat', { status: 'private' } )
		).id;
		ids.password = (
			await create( 'Beitrag Passwort', { password: 'geheim' } )
		).id;
	} );

	test.afterAll( async ( { requestUtils } ) => {
		await requestUtils.deleteAllPosts();
		if ( category ) {
			await requestUtils.rest( {
				path: `/wp/v2/categories/${ category.id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
	} );

	const query = ( extra = {} ) => ( {
		taxQuery: { category: [ category.id ] },
		orderBy: 'title',
		order: 'asc',
		...extra,
	} );

	test( 'Karte mit Seitenzahlen, ohne private und geschützte Beiträge', async ( {
		page,
		requestUtils,
	} ) => {
		host = await requestUtils.rest( {
			path: '/wp/v2/posts',
			method: 'POST',
			data: {
				title: 'Beitrag Host',
				status: 'publish',
				date: '2025-01-01T10:00:00',
				categories: [ category.id ],
				content: postsBlock(
					query( {
						uniqueId: 'p0st0001',
						perPage: 2,
						pagination: 'numbers',
						elements: [ 'title', 'date', 'button' ],
					} )
				),
			},
		} );
		const { front, close } = await visitor( page );
		await front.goto( `/?p=${ host.id }` );

		const block = front.locator( '.cf65-p0st0001' );
		await expect( block ).toHaveAttribute( 'id', 'cf65-posts-p0st0001' );
		await expect( block ).toHaveClass( /is-layout-card/ );
		const titles = block.locator( '.cf65-posts__title' );
		await expect( titles ).toHaveText( [ 'Beitrag A', 'Beitrag B' ] );
		await expect( block.locator( '.cf65-posts__date' ) ).toHaveCount( 2 );
		await expect( block.locator( '.cf65-posts__image' ) ).toHaveCount( 0 );
		await expect(
			block.getByRole( 'link', { name: /^Weiterlesen ?: Beitrag A$/ } )
		).toBeVisible();

		// 5 Beiträge (Host ausgeschlossen, Privat und Passwort nie) → 3 Seiten.
		const nav = block.getByRole( 'navigation', { name: 'Seiten' } );
		// Die aktuelle Seite ist kein Link (ohne href), nur markiert.
		const current = nav.locator( '[aria-current="page"]' );
		await expect( nav.getByRole( 'link' ) ).toHaveText( [ '2', '3', '›' ] );
		await expect( current ).toHaveText( '1' );

		await nav.getByRole( 'link', { name: 'Seite 3' } ).click();
		await expect( front ).toHaveURL(
			/[?&]cf65-page-p0st0001=3#cf65-posts-p0st0001$/
		);
		await expect( titles ).toHaveText( [ 'Beitrag E' ] );
		await expect( current ).toHaveText( '3' );
		await expect(
			nav.getByRole( 'link', { name: 'Nächste Seite' } )
		).toHaveCount( 0 );

		// Zurück zur ersten Seite: ohne Parameter.
		await nav.getByRole( 'link', { name: 'Seite 1' } ).click();
		await expect( front ).toHaveURL( /#cf65-posts-p0st0001$/ );
		expect( front.url() ).not.toContain( 'cf65-page' );
		await expect( current ).toHaveText( '1' );

		// Ungültige Seitenzahl → erste Seite.
		await front.goto( `/?p=${ host.id }&cf65-page-p0st0001=abc` );
		await expect( titles ).toHaveText( [ 'Beitrag A', 'Beitrag B' ] );

		// Nur der Block (das Theme listet eigene Beiträge darunter).
		const html = await block.innerHTML();
		expect( html ).not.toContain( 'Beitrag Privat' );
		expect( html ).not.toContain( 'Beitrag Passwort' );
		await close();
	} );

	test( 'Liste, Filter und unbekannte Sortierfelder', async ( {
		page,
		requestUtils,
	} ) => {
		const content = [
			postsBlock(
				query( {
					uniqueId: 'p0st0002',
					layout: 'list',
					include: [ ids.B, ids.D ],
					elements: [ 'title', 'excerpt' ],
					excerptLength: 5,
				} )
			),
			postsBlock(
				query( {
					uniqueId: 'p0st0003',
					exclude: [ ids.A ],
					perPage: 1,
					orderBy: 'meta',
					metaKey: '_edit_lock',
					order: 'desc',
				} )
			),
			postsBlock(
				query( {
					uniqueId: 'p0st0004',
					postType: 'attachment',
				} )
			),
			postsBlock( {
				uniqueId: 'p0st0005',
				include: [ 999999 ],
				noResults: 'Nichts da.',
			} ),
		].join( '\n\n' );
		const post = await requestUtils.createPost( {
			title: 'Liste',
			content,
			status: 'publish',
		} );
		const { front, close } = await visitor( page );
		await front.goto( `/?p=${ post.id }` );

		const list = front.locator( '.cf65-p0st0002' );
		await expect( list ).toHaveClass( /is-layout-list/ );
		await expect( list.locator( '.cf65-posts__title' ) ).toHaveText( [
			'Beitrag B',
			'Beitrag D',
		] );
		await expect(
			list.locator( '.cf65-posts__excerpt' ).first()
		).toHaveText( 'Inhalt von Beitrag B mit…' );

		// Meta-Sortierung nach nicht freigegebenem Feld → Datum absteigend.
		await expect(
			front.locator( '.cf65-p0st0003 .cf65-posts__title' )
		).toHaveText( [ 'Beitrag E' ] );
		await expect(
			front.locator( '.cf65-p0st0003 .cf65-posts__pagination' )
		).toHaveCount( 0 );

		await expect( front.locator( '.cf65-p0st0004' ) ).toHaveCount( 0 );
		await expect(
			front.locator( '.cf65-p0st0005 .cf65-posts__empty' )
		).toHaveText( 'Nichts da.' );
		await close();
	} );

	test( 'Item-Template zeigt den jeweiligen Beitrag', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await requestUtils.createPost( {
			title: 'Template',
			content: postsBlock(
				query( {
					uniqueId: 'p0st0006',
					layout: 'template',
					perPage: 3,
				} ),
				heading( 'h3ad0006', TITLE_TOKEN )
			),
			status: 'publish',
		} );
		const { front, close } = await visitor( page );
		await front.goto( `/?p=${ post.id }` );

		const block = front.locator( '.cf65-p0st0006' );
		await expect( block ).toHaveClass( /is-layout-template/ );
		await expect( block.locator( '.cf65-posts__item h3' ) ).toHaveText( [
			'Beitrag A',
			'Beitrag B',
			'Beitrag C',
		] );
		await close();
	} );

	test( 'Editor: Vorschau-Route liefert dieselbe Abfrage', async ( {
		requestUtils,
	} ) => {
		const list = await requestUtils.rest( {
			path: '/cf65-blocks/v1/posts/preview',
			method: 'POST',
			data: {
				attributes: query( { perPage: 3 } ),
				postId: ids.A,
			},
		} );
		expect( list.map( ( item ) => item.id ) ).toEqual( [
			ids.B,
			ids.C,
			ids.D,
		] );
		expect( list[ 0 ].type ).toBe( 'post' );
	} );

	test( 'Editor-Routen nur mit Berechtigung', async ( { playwright } ) => {
		const anonymous = await playwright.request.newContext( {
			baseURL: BASE_URL,
			storageState: { cookies: [], origins: [] },
		} );
		const response = await anonymous.post(
			'/?rest_route=/cf65-blocks/v1/posts/preview',
			{ data: { attributes: {} } }
		);
		expect( response.status() ).toBe( 401 );
		const fields = await anonymous.get(
			'/?rest_route=/cf65-blocks/v1/posts/sort-fields&postType=post'
		);
		expect( fields.status() ).toBe( 401 );
		await anonymous.dispose();
	} );

	test( 'Editor: Block einfügen zeigt Vorschau vom Server', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'cf65/posts',
			attributes: query( { perPage: 2 } ),
		} );
		const canvas = editor.canvas;
		await expect( canvas.locator( '.cf65-posts__title' ) ).toHaveText( [
			'Beitrag A',
			'Beitrag B',
		] );

		// Wechsel zum Item-Template: Vorlagen zur Auswahl.
		await page
			.locator( '.cf65-inspector-tabs' )
			.getByRole( 'button', { name: 'Darstellung', exact: true } )
			.click();
		await page
			.getByRole( 'combobox', { name: 'Layout', exact: true } )
			.selectOption( 'template' );
		await canvas.getByRole( 'button', { name: 'Karte' } ).click();
		// Aktiver Eintrag bearbeitbar, die übrigen als Vorschau.
		const items = canvas.locator( '.cf65-posts__item:visible' );
		await expect( items ).toHaveCount( 2 );
		// Text-Platzhalter zeigen im Editor ihre Bezeichnung.
		await expect( items.locator( 'h3' ) ).toHaveText( [
			'Titel',
			'Titel',
		] );
		await expect( items.nth( 1 ) ).toHaveAttribute( 'role', 'button' );

		// Klick auf die Vorschau macht sie bearbeitbar.
		await items.nth( 1 ).click();
		await expect( items ).toHaveCount( 2 );
		await expect( items.nth( 0 ) ).toHaveAttribute( 'role', 'button' );
		await expect( items.nth( 1 ) ).not.toHaveAttribute( 'role', 'button' );
	} );
} );
