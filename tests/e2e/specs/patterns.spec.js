/**
 * Block-Patterns (UMSETZPLAN E22, Phase 10B).
 *
 * - Alle Patterns sind registriert und im Editor gültig (auch dynamische
 *   Blöcke, die der Vitest-Test nur nachbildet).
 * - Ein Mitarbeiter speichert alle Patterns: Der AttributeGuard entfernt
 *   nichts, kses sortiert nur HTML-Attribute um, die Blöcke bleiben gültig.
 * - Im Frontend erscheinen die Abschnitte ohne PHP-Fehler.
 */
const { readdirSync, readFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );

const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const BASE_URL = process.env.WP_BASE_URL ?? 'http://localhost:8889';
const DIR = join( __dirname, '../../../patterns' );
const SLUGS = readdirSync( DIR )
	.filter( ( file ) => file.endsWith( '.html' ) )
	.map( ( file ) => file.slice( 0, -5 ) )
	.sort();
// Die Beispielseite hat einen eigenen Test.
const CONTENT = SLUGS.filter( ( slug ) => slug !== 'all-blocks' )
	.map( ( slug ) =>
		readFileSync( join( DIR, `${ slug }.html` ), 'utf8' ).trim()
	)
	.join( '\n\n' );

const CONTRIBUTOR = {
	username: 'cf65-pattern-contributor',
	email: 'cf65-pattern-contributor@example.org',
	password: 'cf65-pattern-contributor-pass',
	roles: [ 'contributor' ],
};

test.describe( 'Block-Patterns', () => {
	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.deleteAllUsers();
		await requestUtils.createUser( CONTRIBUTOR );
	} );

	test.afterAll( async ( { requestUtils } ) => {
		await requestUtils.deleteAllUsers();
	} );

	test( 'alle Patterns sind registriert und im Editor gültig', async ( {
		admin,
		page,
	} ) => {
		await admin.createNewPost();
		await page.waitForFunction( () => window.wp?.blocks?.parse );

		const result = await page.evaluate( async () => {
			const { select, dispatch, resolveSelect } = window.wp.data;
			const patterns = (
				await resolveSelect( 'core' ).getBlockPatterns()
			).filter( ( pattern ) =>
				pattern.name.startsWith( 'cf65-blocks/' )
			);
			const categories =
				await resolveSelect( 'core' ).getBlockPatternCategories();

			dispatch( 'core/block-editor' ).resetBlocks( [] );
			for ( const pattern of patterns ) {
				dispatch( 'core/block-editor' ).insertBlocks(
					window.wp.blocks.parse( pattern.content )
				);
			}
			const invalid = [];
			const walk = ( blocks ) =>
				blocks.forEach( ( block ) => {
					if ( ! block.isValid ) {
						invalid.push( block.name );
					}
					walk( block.innerBlocks );
				} );
			walk( select( 'core/block-editor' ).getBlocks() );

			return {
				names: patterns.map( ( pattern ) => pattern.name ).sort(),
				category: categories.some(
					( category ) => category.name === 'cf65-blocks'
				),
				invalid,
				count: select( 'core/block-editor' ).getBlockCount(),
			};
		} );

		expect( result.names ).toEqual(
			SLUGS.map( ( slug ) => `cf65-blocks/${ slug }` )
		);
		expect( result.category ).toBe( true );
		expect( result.invalid ).toEqual( [] );
		// Die Beispielseite besteht aus mehreren Blöcken.
		expect( result.count ).toBeGreaterThan( SLUGS.length );

		// Pattern-Auswahl im Inserter zeigt die Kategorie.
		await page
			.getByRole( 'button', { name: /Block-Inserter|block inserter/i } )
			.first()
			.click();
		await page.getByRole( 'tab', { name: /Vorlagen|Patterns/ } ).click();
		await expect(
			page
				.getByRole( 'tab', { name: 'cf65 Blocks' } )
				.or( page.getByRole( 'button', { name: 'cf65 Blocks' } ) )
		).toBeVisible();
	} );

	test( 'Mitarbeiter: Attribute bleiben beim Speichern erhalten', async ( {
		admin,
		browser,
		page: adminPage,
		requestUtils,
	} ) => {
		const context = await browser.newContext( {
			baseURL: BASE_URL,
			storageState: { cookies: [], origins: [] },
		} );
		const page = await context.newPage();
		await page.goto( '/wp-login.php' );
		await page.fill( '#user_login', CONTRIBUTOR.username );
		await page.fill( '#user_pass', CONTRIBUTOR.password );
		await page.click( '#wp-submit' );
		await page.waitForURL( /wp-admin/ );
		await page.goto( '/wp-admin/post-new.php' );
		await page.waitForFunction( () => window.wp?.apiFetch );
		const id = await page.evaluate(
			async ( content ) =>
				(
					await window.wp.apiFetch( {
						path: '/wp/v2/posts',
						method: 'POST',
						data: { title: 'Patterns', content, status: 'draft' },
					} )
				).id,
			CONTENT
		);
		await context.close();

		const saved = await requestUtils.rest( {
			path: `/wp/v2/posts/${ id }`,
			params: { context: 'edit' },
		} );
		const raw = saved.content.raw;

		// AttributeGuard: alle Block-Kommentare (Attribute) unverändert.
		const comments = ( text ) => text.match( /<!-- \/?wp:[^>]*-->/g );
		expect( comments( raw ) ).toEqual( comments( CONTENT ) );

		// kses sortiert nur HTML-Attribute um; die Blöcke bleiben gültig.
		await admin.createNewPost();
		await adminPage.waitForFunction( () => window.wp?.blocks?.parse );
		const invalid = await adminPage.evaluate( ( content ) => {
			const list = [];
			const walk = ( blocks ) =>
				blocks.forEach( ( block ) => {
					if ( block.name && ! block.isValid ) {
						list.push( block.name );
					}
					walk( block.innerBlocks );
				} );
			walk( window.wp.blocks.parse( content ) );
			return list;
		}, raw );
		expect( invalid ).toEqual( [] );
	} );

	test( 'Beispielseite: jeder Block erscheint, Bilder laden, kein Überlauf', async ( {
		page,
		requestUtils,
	} ) => {
		const patterns = await requestUtils.rest( {
			path: '/wp/v2/block-patterns/patterns',
		} );
		const { content } = patterns.find(
			( { name } ) => name === 'cf65-blocks/all-blocks'
		);
		expect( content ).not.toContain( '.invalid/' );
		const { id } = await requestUtils.createPost( {
			title: 'Beispielseite',
			status: 'publish',
			content,
		} );
		const errors = [];
		page.on( 'pageerror', ( error ) => errors.push( error.message ) );
		await page.goto( `/?p=${ id }` );

		const names = new Set(
			[ ...content.matchAll( /<!-- wp:cf65\/([a-z-]+)/g ) ].map(
				( match ) => match[ 1 ]
			)
		);
		for ( const name of names ) {
			await expect(
				page.locator( `.wp-block-cf65-${ name }` ).first(),
				name
			).toBeAttached();
		}
		// Verzögert geladene Bilder einmal ins Bild holen.
		for ( const image of await page
			.locator( '.entry-content img, .cf65-block img' )
			.all() ) {
			await image.scrollIntoViewIfNeeded();
			await expect
				.poll( () => image.evaluate( ( el ) => el.naturalWidth ) )
				.toBeGreaterThan( 0 );
		}
		expect(
			await page.evaluate(
				() =>
					document.documentElement.scrollWidth -
					document.documentElement.clientWidth
			)
		).toBe( 0 );
		expect( errors ).toEqual( [] );
	} );

	test( 'Frontend zeigt alle Abschnitte', async ( {
		page,
		requestUtils,
	} ) => {
		await requestUtils.createPost( {
			title: 'Ein Beitrag für die Liste',
			status: 'publish',
		} );
		const post = await requestUtils.createPost( {
			title: 'Patterns Frontend',
			status: 'publish',
			content: CONTENT,
		} );
		const errors = [];
		page.on( 'pageerror', ( error ) => errors.push( error.message ) );

		await page.goto( `/?p=${ post.id }` );

		await expect(
			page.getByRole( 'heading', {
				level: 1,
				name: 'Eine klare Aussage zu Ihrem Angebot',
			} )
		).toBeVisible();
		await expect( page.locator( '.cf65-pricing-box' ) ).toHaveCount( 3 );
		await expect( page.locator( '.cf65-accordion-item' ) ).toHaveCount( 4 );
		await expect( page.locator( '.cf65-timeline-item' ) ).toHaveCount( 4 );
		await expect(
			page
				.locator( '.cf65-posts' )
				.getByRole( 'link', {
					name: 'Ein Beitrag für die Liste',
					exact: true,
				} )
				.first()
		).toBeVisible();
		// Stile über die festen IDs (z. B. Hintergrund des Hero).
		await expect( page.locator( '.cf65-phr001' ) ).toHaveCSS(
			'min-height',
			'560px'
		);
		const html = await page.content();
		expect( html ).not.toMatch( /Warning:|Fatal error|Notice:/ );
		expect( errors ).toEqual( [] );
	} );
} );
