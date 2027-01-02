/**
 * Version 1.4: Sammelumwandlung im Tab „Umwandeln“ der Einstellungen.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const ROUTE = '/cf65-blocks/v1/convert';

const stackable = ( content ) => `<!-- wp:paragraph -->
<p>Davor</p>
<!-- /wp:paragraph -->

<!-- wp:stackable/columns {"uniqueId":"aaaaaaa"} -->
<div class="wp-block-stackable-columns stk-block"><div class="stk-row"><!-- wp:stackable/column {"uniqueId":"bbbbbbb"} -->
<div class="wp-block-stackable-column stk-block"><div class="stk-column-wrapper"><!-- wp:stackable/heading {"uniqueId":"ccccccc","textTag":"h3","textColor1":"#ff0000"} -->
<div class="wp-block-stackable-heading stk-block"><h3 class="stk-block-heading__text">${ content }</h3></div>
<!-- /wp:stackable/heading --></div></div>
<!-- /wp:stackable/column --></div></div>
<!-- /wp:stackable/columns -->`;

// Zeile mit Spalte und Überschrift aus Greenshift.
const greenshift = (
	content
) => `<!-- wp:greenshift-blocks/row {"id":"gsbp-1"} -->
<div class="wp-block-greenshift-blocks-row gspb_row"><div class="gspb_row__content"><!-- wp:greenshift-blocks/row-column {"id":"gsbp-2","width":"12"} -->
<div class="wp-block-greenshift-blocks-row-column gspb_row__col--12"><!-- wp:greenshift-blocks/heading {"id":"gsbp-3","headingTag":"h3","headingContent":"${ content }","typography":{"color":"#ff0000"}} -->
<h3 class="gspb_heading">${ content }</h3>
<!-- /wp:greenshift-blocks/heading --></div>
<!-- /wp:greenshift-blocks/row-column --></div></div>
<!-- /wp:greenshift-blocks/row -->`;

// Jeder Inhalt braucht mehrere Anfragen nacheinander.
const SLOW = { timeout: 30000 };

test.describe( 'Blöcke gesammelt umwandeln', () => {
	const created = [];

	test.afterAll( async ( { requestUtils } ) => {
		for ( const [ type, id ] of created ) {
			await requestUtils.rest( {
				path: `/wp/v2/${ type }/${ id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
	} );

	const raw = async ( requestUtils, [ type, id ] ) =>
		(
			await requestUtils.rest( {
				path: `/wp/v2/${ type }/${ id }`,
				params: { context: 'edit' },
			} )
		).content.raw;

	test( 'auswählen, umwandeln, zurücksetzen', async ( {
		admin,
		page,
		requestUtils,
	} ) => {
		const titles = [ 'Sammel A', 'Sammel B', 'Sammel C' ];
		for ( const title of titles ) {
			const type = title === 'Sammel B' ? 'pages' : 'posts';
			const { id } = await requestUtils.rest( {
				path: `/wp/v2/${ type }`,
				method: 'POST',
				data: { title, status: 'publish', content: stackable( title ) },
			} );
			created.push( [ type, id ] );
		}
		const [ a, b, c ] = created;
		const original = await raw( requestUtils, a );

		await admin.visitAdminPage( 'options-general.php', 'page=cf65-blocks' );
		await page.getByRole( 'tab', { name: 'Umwandeln' } ).click();
		const row = ( title ) =>
			page.getByRole( 'row' ).filter( { hasText: title } );
		for ( const title of titles ) {
			await expect( row( title ) ).toContainText( '3 Blöcke', SLOW );
		}
		// C abwählen; ohne bestätigte Sicherung bleibt der Knopf gesperrt.
		await row( 'Sammel C' ).getByRole( 'checkbox' ).uncheck();
		const start = page.getByRole( 'button', { name: /umwandeln$/ } );
		await expect( start ).toBeDisabled();
		await page.getByLabel( /Sicherung der Website/ ).check();
		await start.click();
		await expect( row( 'Sammel A' ) ).toContainText( 'Umgewandelt', SLOW );
		await expect( row( 'Sammel B' ) ).toContainText( 'Umgewandelt', SLOW );

		for ( const item of [ a, b ] ) {
			const content = await raw( requestUtils, item );
			expect( content ).not.toContain( 'wp:stackable/' );
			expect( content ).toContain( '<p>Davor</p>' );
		}
		expect( await raw( requestUtils, c ) ).toContain( 'wp:stackable/' );

		// Zurücksetzen stellt den Inhalt Zeichen für Zeichen wieder her.
		await expect(
			page.getByText( '2 Inhalte sind umgewandelt.' )
		).toBeVisible( SLOW );
		await row( 'Sammel A' )
			.getByRole( 'button', { name: 'Zurücksetzen' } )
			.click();
		await expect( row( 'Sammel A' ) ).toContainText( '3 Blöcke', SLOW );
		expect( await raw( requestUtils, a ) ).toBe( original );

		// Frontend und Editor.
		await page.goto( `/?page_id=${ b[ 1 ] }` );
		await expect(
			page.locator( 'h3.cf65-heading', { hasText: 'Sammel B' } )
		).toHaveCSS( 'color', 'rgb(255, 0, 0)' );
		await admin.editPost( b[ 1 ] );
		const blocks = await page.evaluate( () => {
			const flat = ( list ) =>
				list.flatMap( ( block ) => [
					block.name + ( block.isValid ? '' : ' ungültig' ),
					...flat( block.innerBlocks ),
				] );
			return flat(
				window.wp.data.select( 'core/block-editor' ).getBlocks()
			);
		} );
		expect( blocks ).toEqual( [
			'core/paragraph',
			'cf65/columns',
			'cf65/column',
			'cf65/heading',
		] );
	} );

	test( 'Greenshift: gefunden, umgewandelt, im Editor gültig', async ( {
		admin,
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.rest( {
			path: '/wp/v2/pages',
			method: 'POST',
			data: {
				title: 'Sammel Greenshift',
				status: 'publish',
				content: greenshift( 'Grün' ),
			},
		} );
		created.push( [ 'pages', id ] );
		await admin.visitAdminPage( 'options-general.php', 'page=cf65-blocks' );
		await page.getByRole( 'tab', { name: 'Umwandeln' } ).click();
		const row = page
			.getByRole( 'row' )
			.filter( { hasText: 'Sammel Greenshift' } );
		await expect( row ).toContainText( '3 Blöcke', SLOW );
		await page.getByLabel( /Sicherung der Website/ ).check();
		await page.getByRole( 'button', { name: /umwandeln$/ } ).click();
		await expect( row ).toContainText( 'Umgewandelt', SLOW );
		expect( await raw( requestUtils, [ 'pages', id ] ) ).not.toContain(
			'greenshift'
		);
		await page.goto( `/?page_id=${ id }` );
		await expect(
			page.locator( 'h3.cf65-heading', { hasText: 'Grün' } )
		).toHaveCSS( 'color', 'rgb(255, 0, 0)' );
	} );

	test( 'Gruppen nach Art, leere Überreste nicht vorausgewählt', async ( {
		admin,
		page,
		requestUtils,
	} ) => {
		const rest =
			'<!-- wp:stackable/text --><div class="stk-block"><p class="stk-block-text__text"></p></div><!-- /wp:stackable/text -->';
		for ( const [ type, title, content ] of [
			[ 'posts', 'Gruppe Leer', rest ],
			[ 'pages', 'Gruppe Voll', stackable( 'Voll' ) ],
		] ) {
			const { id } = await requestUtils.rest( {
				path: `/wp/v2/${ type }`,
				method: 'POST',
				data: { title, status: 'publish', content },
			} );
			created.push( [ type, id ] );
		}
		await admin.visitAdminPage( 'options-general.php', 'page=cf65-blocks' );
		await page.getByRole( 'tab', { name: 'Umwandeln' } ).click();
		const empty = page.getByRole( 'row' ).filter( {
			hasText: 'Gruppe Leer',
		} );
		const full = page.getByRole( 'row' ).filter( {
			hasText: 'Gruppe Voll',
		} );
		await expect( empty ).toContainText( 'nur leere Blöcke', SLOW );
		await expect( full ).toContainText( '3 Blöcke', SLOW );
		await expect( full.getByRole( 'checkbox' ) ).toBeChecked( SLOW );
		await expect( empty.getByRole( 'checkbox' ) ).not.toBeChecked();

		await page.getByRole( 'checkbox', { name: /^Posts \(/ } ).check();
		await expect( empty.getByRole( 'checkbox' ) ).toBeChecked();
		await page.getByRole( 'checkbox', { name: /^Pages \(/ } ).uncheck();
		await expect( full.getByRole( 'checkbox' ) ).not.toBeChecked();
	} );

	test( 'Server: veralteter Stand, spätere Änderung, Rechte', async ( {
		page,
		admin,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPost( {
			title: 'Sammel D',
			status: 'publish',
			content: stackable( 'D' ),
		} );
		created.push( [ 'posts', id ] );
		const call = ( path, data ) =>
			requestUtils
				.rest( {
					path: `${ ROUTE }/${ id }${ path }`,
					method: 'POST',
					data,
				} )
				.then(
					() => 'ok',
					( { code } ) => code
				);
		const { hash } = await requestUtils.rest( {
			path: `${ ROUTE }/${ id }`,
		} );

		expect( await call( '', { content: 'x', hash: 'falsch' } ) ).toBe(
			'cf65_changed'
		);
		expect( await call( '/restore', {} ) ).toBe( 'cf65_no_backup' );
		expect(
			await call( '', { content: '<p>Neu \\"1\\"</p>', hash } )
		).toBe( 'ok' );
		await requestUtils.rest( {
			path: `/wp/v2/posts/${ id }`,
			method: 'POST',
			data: { content: '<p>Von Hand</p>' },
		} );
		expect( await call( '/restore', {} ) ).toBe( 'cf65_edited' );
		expect( await raw( requestUtils, [ 'posts', id ] ) ).toBe(
			'<p>Von Hand</p>'
		);
		expect( await call( '/restore', { force: true } ) ).toBe( 'ok' );
		expect( await raw( requestUtils, [ 'posts', id ] ) ).toBe(
			stackable( 'D' )
		);

		// Ohne Anmeldung (REST ohne Nonce) ist keine Route erreichbar.
		await admin.visitAdminPage( 'index.php' );
		const statuses = await page.evaluate(
			async ( paths ) =>
				Promise.all(
					paths.map(
						async ( path ) =>
							( await fetch( path, { credentials: 'omit' } ) )
								.status
					)
				),
			[ ROUTE, `${ ROUTE }/${ id }` ].map(
				( path ) => `/index.php?rest_route=${ path }`
			)
		);
		expect( statuses ).toEqual( [ 401, 401 ] );
	} );
} );
