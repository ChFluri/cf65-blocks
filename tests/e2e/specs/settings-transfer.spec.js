/**
 * Phase 9B: CSS pro Blocktyp und Import/Export der Einstellungen.
 */
const { readFile, writeFile } = require( 'node:fs/promises' );
const { tmpdir } = require( 'node:os' );
const { join } = require( 'node:path' );

const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const PATH = '/cf65-blocks/v1/settings';

const HEADING = `<!-- wp:cf65/heading {"uniqueId":"bcss0001","content":"Typ-CSS"} -->
<h2 class="wp-block-cf65-heading cf65-block cf65-heading cf65-bcss0001">Typ-CSS</h2>
<!-- /wp:cf65/heading -->`;

const OWN = `<!-- wp:cf65/heading {"uniqueId":"bcss0002","content":"Eigenes","textColor":"#ff0000"} -->
<h2 class="wp-block-cf65-heading cf65-block cf65-heading cf65-bcss0002">Eigenes</h2>
<!-- /wp:cf65/heading -->`;

const TEXT = `<!-- wp:cf65/text {"uniqueId":"bcss0003","content":"Nur Text"} -->
<p class="wp-block-cf65-text cf65-block cf65-text cf65-bcss0003">Nur Text</p>
<!-- /wp:cf65/text -->`;

test.describe( 'Block-CSS und Import/Export', () => {
	const reset = ( requestUtils ) =>
		requestUtils.rest( {
			path: PATH,
			method: 'POST',
			data: { blockCss: {}, roles: {} },
		} );
	const posts = [];

	test.afterAll( async ( { requestUtils } ) => {
		await reset( requestUtils );
		for ( const id of posts ) {
			await requestUtils.rest( {
				path: `/wp/v2/posts/${ id }`,
				method: 'DELETE',
				params: { force: true },
			} );
		}
	} );

	test( 'Block-CSS: Seite, Frontend und Editor', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		await reset( requestUtils );
		await admin.visitAdminPage( 'options-general.php', 'page=cf65-blocks' );
		await page.getByRole( 'tab', { name: 'Block-CSS' } ).click();
		await page
			.getByRole( 'combobox', { name: 'Block', exact: true } )
			.selectOption( 'cf65/heading' );
		await page.getByRole( 'button', { name: 'Ganzer Block' } ).click();
		await page.keyboard.type( 'color: rgb(4, 5, 6);' );
		const css = page.getByRole( 'textbox', { name: 'CSS' } );
		await css.press( 'Control+End' );
		await page.keyboard.type( '\n@import url(x.css);' );
		await expect(
			page.locator( '.components-notice.is-warning' )
		).toContainText( '@import url(x.css);' );
		await page.getByRole( 'button', { name: 'Speichern' } ).click();
		await expect(
			page.locator( '.components-notice.is-success' )
		).toBeVisible();

		const saved = await requestUtils.rest( { path: PATH } );
		expect( saved.blockCss[ 'cf65/heading' ] ).toBe(
			'& {\n\tcolor: rgb(4, 5, 6);\n}\n\n@import url(x.css);'
		);
		expect( saved.canCss ).toBe( true );

		// Fremde Blöcke fallen weg.
		const cleaned = await requestUtils.rest( {
			path: PATH,
			method: 'POST',
			data: {
				blockCss: {
					...saved.blockCss,
					'core/paragraph': 'p { color: red }',
				},
			},
		} );
		expect( Object.keys( cleaned.blockCss ) ).toEqual( [ 'cf65/heading' ] );

		const withHeading = await requestUtils.createPost( {
			title: 'Typ-CSS',
			status: 'publish',
			content: HEADING + OWN,
		} );
		const withoutHeading = await requestUtils.createPost( {
			title: 'Ohne Überschrift',
			status: 'publish',
			content: TEXT,
		} );
		posts.push( withHeading.id, withoutHeading.id );

		await page.goto( `/?p=${ withHeading.id }` );
		await expect( page.locator( '.cf65-bcss0001' ) ).toHaveCSS(
			'color',
			'rgb(4, 5, 6)'
		);
		// Einstellung am Block hat Vorrang.
		await expect( page.locator( '.cf65-bcss0002' ) ).toHaveCSS(
			'color',
			'rgb(255, 0, 0)'
		);
		const html = await page.content();
		expect( html ).toContain(
			'.wp-block-cf65-heading{color:rgb(4, 5, 6)}'
		);
		expect( html ).not.toContain( 'x.css' );

		await page.goto( `/?p=${ withoutHeading.id }` );
		await expect( page.locator( '.cf65-bcss0003' ) ).toBeVisible();
		expect( await page.content() ).not.toContain(
			'.wp-block-cf65-heading{'
		);

		await admin.editPost( withHeading.id );
		await expect( editor.canvas.locator( '.cf65-bcss0001' ) ).toHaveCSS(
			'color',
			'rgb(4, 5, 6)'
		);
	} );

	test( 'Export und Import über die Seite', async ( {
		admin,
		page,
		requestUtils,
	} ) => {
		await requestUtils.rest( {
			path: PATH,
			method: 'POST',
			data: {
				blockCss: { 'cf65/text': 'a { color: rgb(7, 8, 9) }' },
				roles: { editor: { panels: [ 'motion' ] } },
			},
		} );
		await admin.visitAdminPage( 'options-general.php', 'page=cf65-blocks' );
		await page.getByRole( 'tab', { name: 'Import/Export' } ).click();
		await page.getByRole( 'checkbox', { name: 'Eigene Icons' } ).uncheck();

		const [ download ] = await Promise.all( [
			page.waitForEvent( 'download' ),
			page.getByRole( 'button', { name: 'Datei herunterladen' } ).click(),
		] );
		expect( download.suggestedFilename() ).toMatch(
			/^cf65-blocks-einstellungen-\d{4}-\d{2}-\d{2}\.json$/
		);
		const file = JSON.parse(
			await readFile( await download.path(), 'utf8' )
		);
		expect( file.format ).toBe( 'cf65-blocks-settings' );
		expect( Object.keys( file.areas ) ).toEqual( [
			'global',
			'styles',
			'roles',
			'blockCss',
			'options',
		] );
		expect( file.areas.blockCss ).toEqual( {
			'cf65/text': 'a { color: rgb(7, 8, 9) }',
		} );

		// Zielzustand ändern, dann nur Rollen und Block-CSS zurückholen.
		await requestUtils.rest( {
			path: PATH,
			method: 'POST',
			data: { blockCss: {}, roles: {}, options: { autoRecovery: false } },
		} );
		file.areas.roles.gibtsnicht = { panels: [ 'motion' ] };
		const upload = join( tmpdir(), `cf65-import-${ Date.now() }.json` );
		await writeFile( upload, JSON.stringify( file ) );

		await page.reload();
		await page.getByRole( 'tab', { name: 'Import/Export' } ).click();
		await page.locator( 'input[type="file"]' ).setInputFiles( upload );
		const choice = page.locator( '.cf65-settings__import' );
		await expect( choice ).toContainText( 'Bereiche aus' );
		await choice
			.getByRole( 'checkbox', { name: 'Farben und Typografie' } )
			.uncheck();
		await choice.getByRole( 'checkbox', { name: 'Block-Stile' } ).uncheck();
		await choice.getByRole( 'checkbox', { name: 'Allgemein' } ).uncheck();
		await page
			.getByRole( 'button', { name: 'Importieren und ersetzen' } )
			.click();
		await expect(
			page.locator( '.components-notice.is-success' )
		).toContainText( 'Einstellungen importiert.' );

		const after = await requestUtils.rest( { path: PATH } );
		expect( after.blockCss ).toEqual( {
			'cf65/text': 'a { color: rgb(7, 8, 9) }',
		} );
		expect( after.roles ).toEqual( {
			editor: { blocks: [], panels: [ 'motion' ] },
		} );
		// Nicht gewählt: bleibt.
		expect( after.options.autoRecovery ).toBe( false );

		await requestUtils.rest( {
			path: PATH,
			method: 'POST',
			data: { options: { autoRecovery: true, coreConditions: true } },
		} );
	} );

	test( 'Import lehnt fremde Dateien ab', async ( { requestUtils } ) => {
		// requestUtils.rest wirft bei Fehlern den Antwortkörper.
		await expect(
			requestUtils.rest( {
				path: `${ PATH }/import`,
				method: 'POST',
				data: { file: { format: 'anderes' }, areas: [ 'roles' ] },
			} )
		).rejects.toMatchObject( {
			code: 'cf65_invalid_file',
			message: 'Die Datei ist kein Export von cf65 Blocks.',
		} );
		await expect(
			requestUtils.rest( {
				path: `${ PATH }/import`,
				method: 'POST',
				data: {
					file: {
						format: 'cf65-blocks-settings',
						version: 1,
						areas: {},
					},
					areas: [ 'boese' ],
				},
			} )
		).rejects.toMatchObject( { code: 'rest_invalid_param' } );
	} );
} );
