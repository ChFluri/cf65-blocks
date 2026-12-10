/**
 * Phase 11A: Posts-Block mit „Beiträge des aktuellen Archivs“
 * (`inheritQuery`).
 *
 * Eine Kategorie-Vorlage des Themes (Website-Editor) enthält den Block; im
 * Kategorie-Archiv zeigt er die Beiträge der Hauptabfrage mit den Seiten
 * des Archivs (…/page/2/). Ausserhalb von Archiven gilt die einfache
 * eigene Abfrage. Geprüft wird als Besucher.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const BASE_URL = process.env.WP_BASE_URL ?? 'http://localhost:8889';

const block = ( attrs ) =>
	`<!-- wp:cf65/posts ${ JSON.stringify( attrs ) } /-->`;

const ARCHIVE_BLOCK = block( {
	uniqueId: 'arch01',
	inheritQuery: true,
	layout: 'list',
	elements: [ 'title' ],
	perPage: 4,
	pagination: 'numbers',
	// Wird im Archiv ignoriert.
	order: 'asc',
	offset: 1,
} );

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

test.describe( 'Posts-Block im Archiv', () => {
	let category;
	let template;
	let perPage;
	const ids = {};

	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.deleteAllPosts();
		category = await requestUtils.rest( {
			path: '/wp/v2/categories',
			method: 'POST',
			data: { name: `cf65 Archiv ${ Date.now() }` },
		} );
		for ( const [ index, letter ] of [ 'A', 'B', 'C' ].entries() ) {
			ids[ letter ] = (
				await requestUtils.rest( {
					path: '/wp/v2/posts',
					method: 'POST',
					data: {
						title: `Archiv ${ letter }`,
						status: 'publish',
						categories: [ category.id ],
						date: `2026-02-0${ index + 1 }T10:00:00`,
					},
				} )
			).id;
		}
		ids.other = (
			await requestUtils.rest( {
				path: '/wp/v2/posts',
				method: 'POST',
				data: {
					title: 'Ausserhalb',
					status: 'publish',
					date: '2026-03-01T10:00:00',
				},
			} )
		).id;
		perPage = ( await requestUtils.rest( { path: '/wp/v2/settings' } ) )
			.posts_per_page;
		await requestUtils.rest( {
			path: '/wp/v2/settings',
			method: 'POST',
			data: { posts_per_page: 2 },
		} );
		template = await requestUtils.rest( {
			path: '/wp/v2/templates',
			method: 'POST',
			data: {
				slug: `category-${ category.slug }`,
				title: 'cf65 Archiv',
				content: ARCHIVE_BLOCK,
			},
		} );
	} );

	test.afterAll( async ( { requestUtils } ) => {
		if ( template?.id ) {
			await requestUtils.rest( {
				path: `/wp/v2/templates/${ template.id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
		if ( perPage ) {
			await requestUtils.rest( {
				path: '/wp/v2/settings',
				method: 'POST',
				data: { posts_per_page: perPage },
			} );
		}
		await requestUtils.deleteAllPosts();
		if ( category?.id ) {
			await requestUtils.rest( {
				path: `/wp/v2/categories/${ category.id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
	} );

	test( 'Kategorie-Archiv mit Seiten des Archivs', async ( { page } ) => {
		const { front, close } = await visitor( page );
		await front.goto( category.link );
		const posts = front.locator( '.wp-block-cf65-posts' );
		await expect( posts ).toHaveCount( 1 );
		// Reihenfolge und Anzahl der Hauptabfrage (neueste zuerst, 2 pro Seite).
		await expect( posts.locator( '.cf65-posts__title' ) ).toHaveText( [
			'Archiv C',
			'Archiv B',
		] );
		const nav = posts.getByRole( 'navigation', { name: 'Seiten' } );
		await nav.getByRole( 'link', { name: 'Seite 2' } ).click();
		await expect( front ).toHaveURL( /\/page\/2\/#cf65-posts-arch01$/ );
		await expect(
			front.locator( '.wp-block-cf65-posts .cf65-posts__title' )
		).toHaveText( [ 'Archiv A' ] );
		await expect(
			front.getByRole( 'link', { name: 'Seite 1' } )
		).toHaveAttribute( 'href', `${ category.link }#cf65-posts-arch01` );
		await close();
	} );

	test( 'Ausserhalb von Archiven gilt die eigene Abfrage', async ( {
		page,
		requestUtils,
	} ) => {
		const host = await requestUtils.rest( {
			path: '/wp/v2/pages',
			method: 'POST',
			data: {
				title: 'Archiv-Fallback',
				status: 'publish',
				content: block( {
					uniqueId: 'arch02',
					inheritQuery: true,
					layout: 'list',
					elements: [ 'title' ],
					perPage: 2,
					order: 'asc',
					taxQuery: { category: [ category.id ] },
				} ),
			},
		} );
		const { front, close } = await visitor( page );
		await front.goto( host.link );
		// Filter und Sortierung zählen nicht, nur Typ und Anzahl.
		await expect(
			front.locator( '.wp-block-cf65-posts .cf65-posts__title' )
		).toHaveText( [ 'Ausserhalb', 'Archiv C' ] );
		await close();
		await requestUtils.rest( {
			path: `/wp/v2/pages/${ host.id }`,
			method: 'DELETE',
			params: { force: true },
		} );
	} );
} );
