/**
 * Version 1.4: Stackable-Blöcke umwandeln. Stackable ist in der
 * Testumgebung nicht installiert, der Editor kennt die Blöcke also nicht.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const ICON =
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M1 1h8v8H1z"/></svg>';

const CONTENT = `<!-- wp:paragraph -->
<p>Davor</p>
<!-- /wp:paragraph -->

<!-- wp:stackable/columns {"uniqueId":"aaaaaaa"} -->
<div class="wp-block-stackable-columns stk-block"><div class="stk-row"><!-- wp:stackable/column {"uniqueId":"bbbbbbb"} -->
<div class="wp-block-stackable-column stk-block"><div class="stk-column-wrapper"><!-- wp:stackable/heading {"uniqueId":"ccccccc","textTag":"h3","textColor1":"#ff0000"} -->
<div class="wp-block-stackable-heading stk-block"><h3 class="stk-block-heading__text">Umgewandelt</h3></div>
<!-- /wp:stackable/heading -->

<!-- wp:stackable/icon {"uniqueId":"ddddddd","icon":${ JSON.stringify( ICON )
	.replace( /</g, '\\u003c' )
	.replace( />/g, '\\u003e' ) },"iconSize":40} -->
<div class="wp-block-stackable-icon stk-block"></div>
<!-- /wp:stackable/icon -->

<!-- wp:shortcode -->
[unbekannt]
<!-- /wp:shortcode --></div></div>
<!-- /wp:stackable/column --></div></div>
<!-- /wp:stackable/columns -->`;

const openDialog = async ( page ) => {
	await page
		.getByRole( 'region', { name: /top bar/i } )
		.getByRole( 'button', { name: 'Options', exact: true } )
		.click();
	const item = page.getByRole( 'menuitem', {
		name: 'In cf65-Blöcke umwandeln',
	} );
	const panels = page.getByRole( 'menuitem', { name: 'Panels' } );
	await expect( item.or( panels ).first() ).toBeVisible();
	// Ab WP 7.2 liegen Einträge von Plugins in einem Untermenü.
	if ( await panels.isVisible() ) {
		await panels.click();
	}
	await item.click();
};

// Verlinkte Kachel: Abstandhalter, darunter ein nach oben versetzter Text.
const LINKED = `<!-- wp:stackable/columns {"uniqueId":"eeeeeee"} -->
<div class="wp-block-stackable-columns stk-block"><div class="stk-row"><!-- wp:stackable/column {"uniqueId":"fffffff"} -->
<div class="wp-block-stackable-column stk-block"><div class="stk-column-wrapper"><!-- wp:stackable/spacer {"uniqueId":"abababa","height":200} -->
<div class="wp-block-stackable-spacer stk-block"></div>
<!-- /wp:stackable/spacer -->

<!-- wp:stackable/text {"uniqueId":"cdcdcdc","positionNum":{"top":-30,"right":"","bottom":"","left":""}} -->
<div class="wp-block-stackable-text stk-block"><p class="stk-block-text__text">Kachel</p></div>
<!-- /wp:stackable/text --></div><a class="stk-link stk-block-link" href="#ziel" aria-hidden="true" tabindex="-1"></a></div>
<!-- /wp:stackable/column --></div></div>
<!-- /wp:stackable/columns -->`;

test.describe( 'Stackable-Blöcke umwandeln', () => {
	let post;
	let linked;
	const icons = new Set();

	test.afterAll( async ( { requestUtils } ) => {
		for ( const name of icons ) {
			await requestUtils
				.rest( {
					path: `/cf65-blocks/v1/icons/${ name }`,
					method: 'DELETE',
				} )
				.catch( () => {} );
		}
		for ( const { id } of [ post, linked ].filter( Boolean ) ) {
			await requestUtils.rest( {
				path: `/wp/v2/posts/${ id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
	} );

	test( 'über das Optionen-Menü, mit Rückgängig und Frontend', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		post = await requestUtils.createPost( {
			title: 'Umwandeln',
			status: 'publish',
			content: CONTENT,
		} );
		await admin.editPost( post.id );

		await openDialog( page );
		const dialog = page.getByRole( 'dialog', {
			name: 'In cf65-Blöcke umwandeln',
		} );
		await expect( dialog ).toContainText( '4 ' );
		await dialog.locator( 'button.is-primary' ).click();
		await expect( dialog ).toBeHidden();

		const content = await editor.getEditedPostContent();
		expect( content ).not.toContain( 'wp:stackable/' );
		expect( content ).toContain( 'wp:cf65/columns' );
		expect( content ).toContain( '[unbekannt]' );
		expect( content ).toContain( '<p>Davor</p>' );
		const icon = /"icon":"(custom-stackable-[0-9a-f]{16})"/.exec(
			content
		)?.[ 1 ];
		expect( icon ).toBeTruthy();
		icons.add( icon );

		// Ein Schritt zurück stellt alles wieder her.
		await page
			.getByRole( 'region', { name: /top bar/i } )
			.getByRole( 'button', { name: 'Undo' } )
			.click();
		await expect
			.poll( () => editor.getEditedPostContent() )
			.toContain( 'wp:stackable/columns' );

		await openDialog( page );
		await dialog.locator( 'button.is-primary' ).click();
		await expect( dialog ).toBeHidden();
		expect( await editor.getEditedPostContent() ).toContain(
			`"icon":"${ icon }"`
		);
		await page.evaluate( () =>
			window.wp.data.dispatch( 'core/editor' ).savePost()
		);

		await page.goto( `/?p=${ post.id }` );
		const heading = page.getByRole( 'heading', { name: 'Umgewandelt' } );
		await expect( heading ).toHaveCSS( 'color', 'rgb(255, 0, 0)' );
		await expect( page.locator( '.cf65-icon svg path' ) ).toHaveCount( 1 );
	} );

	test( 'Link einer Spalte bedeckt die ganze Spalte', async ( {
		admin,
		page,
		requestUtils,
	} ) => {
		linked = await requestUtils.createPost( {
			title: 'Kachel',
			status: 'publish',
			content: LINKED,
		} );
		await admin.editPost( linked.id );
		await openDialog( page );
		const dialog = page.getByRole( 'dialog', {
			name: 'In cf65-Blöcke umwandeln',
		} );
		await dialog.locator( 'button.is-primary' ).click();
		await expect( dialog ).toBeHidden();
		await page.evaluate( () =>
			window.wp.data.dispatch( 'core/editor' ).savePost()
		);

		await page.goto( `/?p=${ linked.id }` );
		const column = page.locator( '.cf65-column' );
		// Oben links, weit weg vom Text.
		await column.click( { position: { x: 5, y: 5 } } );
		await expect( page ).toHaveURL( /#ziel$/ );
	} );
} );
