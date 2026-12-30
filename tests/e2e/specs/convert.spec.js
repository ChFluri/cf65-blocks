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

test.describe( 'Stackable-Blöcke umwandeln', () => {
	let post;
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
		if ( post ) {
			await requestUtils.rest( {
				path: `/wp/v2/posts/${ post.id }`,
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

		const convert = async () => {
			await page
				.getByRole( 'region', { name: /top bar/i } )
				.getByRole( 'button', { name: 'Options', exact: true } )
				.click();
			const item = page.getByRole( 'menuitem', { name: /Stackable/ } );
			const panels = page.getByRole( 'menuitem', { name: 'Panels' } );
			await expect( item.or( panels ).first() ).toBeVisible();
			// Ab WP 7.2 liegen Einträge von Plugins in einem Untermenü.
			if ( await panels.isVisible() ) {
				await panels.click();
			}
			await item.click();
		};
		await convert();
		const dialog = page.getByRole( 'dialog', { name: /Stackable/ } );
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

		await convert();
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
} );
