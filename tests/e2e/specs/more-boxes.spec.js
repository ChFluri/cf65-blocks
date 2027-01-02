/**
 * Kurztext bei „Mehr anzeigen“, Inhalt der Bild-Box erst bei Hover, Form
 * der Zahlen-Box, Trenner in voller Breite und Kommentare bei Beiträgen.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

let pageId;
test.afterEach( async ( { requestUtils } ) => {
	if ( pageId ) {
		await requestUtils.rest( {
			method: 'DELETE',
			path: `/wp/v2/pages/${ pageId }`,
			params: { force: true },
		} );
		pageId = undefined;
	}
} );

test( 'Kurztext, Hover-Inhalt, Form, volle Breite und Kommentare im Frontend', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const post = await requestUtils.createPost( {
		title: 'Mit Kommentaren',
		status: 'publish',
	} );
	await admin.createNewPost();
	const text = ( content ) => ( {
		name: 'cf65/text',
		attributes: { content },
	} );
	for ( const block of [
		{
			name: 'cf65/expand',
			attributes: { teaser: true },
			innerBlocks: [ text( 'Kurz' ), text( 'Lang' ), text( 'Ende' ) ],
		},
		{
			name: 'cf65/image-box',
			attributes: { revealContent: '0', revealShift: '-20px' },
			innerBlocks: [
				{ name: 'cf65/heading', attributes: { content: 'Titel' } },
				text( 'Versteckt' ),
			],
		},
		{
			name: 'cf65/number-box',
			attributes: {
				number: '3',
				shapeSize: { desktop: '120px', mobile: '80px' },
				shapeColor: '#ff0000',
				shapeRadius: '50%',
				shapeAlign: { desktop: 'flex-end' },
			},
		},
		{
			name: 'cf65/separator',
			attributes: { design: 'notch', align: 'full' },
		},
		{
			name: 'cf65/posts',
			attributes: {
				include: [ post.id ],
				elements: [ 'title', 'comments' ],
				columns: { desktop: '1' },
			},
		},
	] ) {
		await editor.insertBlock( block );
	}
	const { id } = await requestUtils.createPage( {
		title: 'Boxen',
		status: 'publish',
		content: await editor.getEditedPostContent(),
	} );
	pageId = id;
	await page.goto( `/?page_id=${ id }` );
	await page.mouse.move( 0, 0 );

	const expand = page.locator( '.cf65-expand' );
	await expect( expand.getByText( 'Kurz' ) ).toBeVisible();
	await expect( expand.getByText( 'Lang' ) ).toBeHidden();
	await expand.getByRole( 'button' ).click();
	await expect( expand.getByText( 'Kurz' ) ).toBeHidden();
	await expect( expand.getByText( 'Lang' ) ).toBeVisible();
	await expect( expand.getByText( 'Ende' ) ).toBeVisible();
	await expand.getByRole( 'button' ).click();
	await expect( expand.getByText( 'Kurz' ) ).toBeVisible();

	// Nach dem Klick kann die Maus über der Box liegen.
	await page.mouse.move( 0, 0 );
	const box = page.locator( '.cf65-image-box' );
	const hidden = box.getByText( 'Versteckt' );
	await expect( box.getByText( 'Titel' ) ).toHaveCSS( 'opacity', '1' );
	await expect( hidden ).toHaveCSS( 'opacity', '0' );
	await expect( hidden ).toHaveCSS( 'translate', '0px -20px' );
	await box.hover();
	await expect( hidden ).toHaveCSS( 'opacity', '1' );

	const number = page.locator( '.cf65-number-box__number' );
	await expect( number ).toHaveCSS( 'width', '120px' );
	await expect( number ).toHaveCSS( 'height', '120px' );
	await expect( number ).toHaveCSS( 'background-color', 'rgb(255, 0, 0)' );
	const [ inner, outer ] = await Promise.all(
		[ number, page.locator( '.cf65-number-box' ) ].map( ( locator ) =>
			locator.boundingBox()
		)
	);
	expect( inner.x + inner.width ).toBeCloseTo( outer.x + outer.width, 0 );

	await expect( page.locator( '.cf65-separator' ) ).toHaveClass(
		/alignfull/
	);
	await expect( page.locator( '.cf65-posts__comments' ) ).toHaveText( /^0 / );

	await page.setViewportSize( { width: 400, height: 800 } );
	await expect( number ).toHaveCSS( 'width', '80px' );

	await requestUtils.rest( {
		method: 'DELETE',
		path: `/wp/v2/posts/${ post.id }`,
		params: { force: true },
	} );
} );
