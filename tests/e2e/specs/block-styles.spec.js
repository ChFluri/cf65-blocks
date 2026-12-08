/**
 * Phase 8B: Block-Stile, Stile kopieren und einfügen.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const PATH = '/cf65-blocks/v1/block-styles';
const RED = 'rgb(255, 0, 0)';
const GREEN = 'rgb(0, 255, 0)';

/**
 * @param {string} id    uniqueId.
 * @param {Object} attrs Weitere Attribute.
 * @return {string} Markup eines Text-Blocks.
 */
const text = ( id, attrs = {} ) =>
	`<!-- wp:cf65/text ${ JSON.stringify( {
		uniqueId: id,
		content: 'Stil',
		...attrs,
	} ) } -->
<p class="wp-block-cf65-text cf65-block cf65-text cf65-${ id }">Stil</p>
<!-- /wp:cf65/text -->`;

test.describe( 'Block-Stile', () => {
	const posts = [];
	const styles = [];

	const createPost = async ( requestUtils, content ) => {
		const post = await requestUtils.createPost( {
			title: 'Block-Stile',
			status: 'publish',
			content,
		} );
		posts.push( post.id );
		return post;
	};
	const createStyle = async ( requestUtils, attributes ) => {
		const style = await requestUtils.rest( {
			path: PATH,
			method: 'POST',
			data: { block: 'cf65/text', name: 'Rot', attributes },
		} );
		styles.push( style.id );
		return style;
	};

	test.afterAll( async ( { requestUtils } ) => {
		for ( const id of styles ) {
			await requestUtils
				.rest( { path: `${ PATH }/${ id }`, method: 'DELETE' } )
				.catch( () => {} );
		}
		for ( const id of posts ) {
			await requestUtils.rest( {
				path: `/wp/v2/posts/${ id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
	} );

	test( 'Frontend: Stil wirkt, Block hat Vorrang, Änderung ohne Neuspeichern', async ( {
		page,
		requestUtils,
	} ) => {
		const style = await createStyle( requestUtils, {
			textColor: '#ff0000',
			content: 'nicht erlaubt',
			fontSize: { desktop: '1px;}' },
		} );
		expect( style.attributes ).toEqual( { textColor: '#ff0000' } );

		const post = await createPost(
			requestUtils,
			[
				text( 'st1lfr01', { cf65Style: style.id } ),
				text( 'st1lfr02', {
					cf65Style: style.id,
					textColor: '#00ff00',
				} ),
			].join( '\n\n' )
		);
		await page.goto( `/?p=${ post.id }` );
		const follows = page.locator( '.cf65-st1lfr01' );
		const own = page.locator( '.cf65-st1lfr02' );
		await expect( follows ).toHaveCSS( 'color', RED );
		await expect( own ).toHaveCSS( 'color', GREEN );

		await requestUtils.rest( {
			path: `${ PATH }/${ style.id }`,
			method: 'POST',
			data: { attributes: { textColor: '#0000ff' } },
		} );
		await page.reload();
		await expect( follows ).toHaveCSS( 'color', 'rgb(0, 0, 255)' );
		await expect( own ).toHaveCSS( 'color', GREEN );
	} );

	test( 'REST: nur mit Berechtigung', async ( { playwright } ) => {
		const visitor = await playwright.request.newContext( {
			baseURL: process.env.WP_BASE_URL ?? 'http://localhost:8889',
			storageState: { cookies: [], origins: [] },
		} );
		const response = await visitor.post( `/?rest_route=${ PATH }`, {
			data: {
				block: 'cf65/text',
				name: 'x',
				attributes: { textColor: '#ff0000' },
			},
		} );
		expect( response.status() ).toBe( 401 );
		await visitor.dispose();
	} );

	test( 'Editor: Stil speichern und wählen, Stile kopieren', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		const post = await createPost(
			requestUtils,
			[
				text( 'st1led01', { textColor: '#ff0000' } ),
				text( 'st1led02' ),
				text( 'st1led03', { textColor: '#00ff00' } ),
			].join( '\n\n' )
		);
		await admin.editPost( post.id );
		const block = ( id ) => editor.canvas.locator( `.cf65-${ id }` );
		const attributes = ( index ) =>
			page.evaluate(
				( i ) =>
					window.wp.data.select( 'core/block-editor' ).getBlocks()[
						i
					].attributes,
				index
			);
		await block( 'st1led01' ).click();
		await editor.openDocumentSettingsSidebar();
		await page
			.locator( '.interface-complementary-area' )
			.getByRole( 'tab', { name: /^(Block)$/ } )
			.click();
		const sidebar = page.locator( '.cf65-inspector-tabs' );
		const openPanel = async () => {
			await sidebar.getByRole( 'tab', { name: 'Style' } ).click();
			const toggle = sidebar.getByRole( 'button', {
				name: /^Block-Stil/,
			} );
			if ( ( await toggle.getAttribute( 'aria-expanded' ) ) !== 'true' ) {
				await toggle.click();
			}
		};

		// Als Stil speichern: Block verliert die eigenen Werte und folgt.
		await openPanel();
		await sidebar
			.getByLabel( 'Als neuen Stil speichern' )
			.fill( 'E2E Stil' );
		await sidebar.getByRole( 'button', { name: 'Stil speichern' } ).click();
		await expect
			.poll( async () => ( await attributes( 0 ) ).cf65Style )
			.toBeTruthy();
		const saved = await attributes( 0 );
		styles.push( saved.cf65Style );
		expect( saved.textColor ).toBeUndefined();
		await expect( block( 'st1led01' ) ).toHaveCSS( 'color', RED );

		// Anderen Block auf den Stil setzen.
		await block( 'st1led02' ).click();
		await openPanel();
		await sidebar
			.getByRole( 'combobox', { name: 'Stil', exact: true } )
			.selectOption( { label: 'E2E Stil' } );
		await expect( block( 'st1led02' ) ).toHaveCSS( 'color', RED );

		// Stile kopieren und einfügen.
		const menu = async ( item ) => {
			await editor.showBlockToolbar();
			await page
				.getByRole( 'button', { name: 'Stile kopieren und einfügen' } )
				.click();
			await page.getByRole( 'menuitem', { name: item } ).click();
		};
		await block( 'st1led03' ).click();
		await menu( 'Stile kopieren' );
		// Nicht klicken: Die Werkzeugleiste verdeckt den Nachbarblock.
		await editor.selectBlocks( block( 'st1led02' ) );
		await menu( 'Stile einfügen' );
		await expect( block( 'st1led02' ) ).toHaveCSS( 'color', GREEN );
		expect( ( await attributes( 1 ) ).cf65Style ).toBeUndefined();
	} );
} );
