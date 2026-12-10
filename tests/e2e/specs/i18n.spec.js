/**
 * Übersetzungen (UMSETZPLAN E22, Phase 10C).
 *
 * Die Testinstanz läuft auf en_US, lädt die Übersetzungen von cf65 Blocks
 * aber nur mit dem Cookie `cf65_e2e_translate` (mu-plugin
 * cf65-test-i18n.php) – alle anderen Tests prüfen die deutschen Quelltexte.
 *
 * - Ohne Cookie: deutsche Texte.
 * - Mit Cookie: Server-Texte, Block-Titel (block.json), Editor-Skripte
 *   (JSON) und Vorlagen (patterns/en_US) auf Englisch; der gespeicherte
 *   Standard-Linktext der Karte wird bei der Ausgabe übersetzt.
 */
const { readFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );

const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const BASE_URL = process.env.WP_BASE_URL ?? 'http://localhost:8889';
const COOKIE = {
	name: 'cf65_e2e_translate',
	value: '1',
	url: BASE_URL,
};

const MAP = readFileSync(
	join( __dirname, '../../fixtures/blocks/map/v1.html' ),
	'utf8'
);

test.describe( 'Übersetzungen', () => {
	let postId;

	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.deleteAllPosts();
		const post = await requestUtils.createPost( {
			title: 'i18n',
			status: 'publish',
			content: MAP,
		} );
		postId = post.id;
	} );

	test.afterAll( async ( { requestUtils } ) => {
		await requestUtils.deleteAllPosts();
	} );

	test( 'ohne Übersetzung: deutsche Quelltexte', async ( { page } ) => {
		await page.goto( `/?p=${ postId }` );
		const map = page.locator( '.cf65-map' ).first();
		await expect(
			map.getByRole( 'button', { name: 'Karte laden' } )
		).toBeVisible();
		await expect(
			map.getByRole( 'link', { name: 'Auf OpenStreetMap öffnen' } )
		).toBeVisible();
	} );

	test( 'en_US: Website auf Englisch', async ( { page, context } ) => {
		await context.addCookies( [ COOKIE ] );
		await page.goto( `/?p=${ postId }` );
		const map = page.locator( '.cf65-map' ).first();
		await expect(
			map.getByRole( 'button', { name: 'Load map' } )
		).toBeVisible();
		await expect(
			map.getByRole( 'link', { name: 'Open on OpenStreetMap' } )
		).toBeVisible();
	} );

	test( 'en_US: Editor, Block-Titel und Vorlagen auf Englisch', async ( {
		admin,
		page,
		context,
	} ) => {
		await context.addCookies( [ COOKIE ] );
		await admin.createNewPost();
		await page.waitForFunction( () =>
			window.wp?.blocks?.getBlockType( 'cf65/accordion' )
		);

		const result = await page.evaluate( async () => {
			const { __ } = window.wp.i18n;
			const patterns = await window.wp.data
				.resolveSelect( 'core' )
				.getBlockPatterns();
			return {
				title: window.wp.blocks.getBlockType( 'cf65/accordion' ).title,
				// Gemeinsames Editor-Skript und Skript eines Blocks.
				editor: __( 'Erweitert', 'cf65-blocks' ),
				block: __( 'Immer nur einen Eintrag öffnen', 'cf65-blocks' ),
				hero: patterns.find(
					( pattern ) => pattern.name === 'cf65-blocks/hero'
				),
			};
		} );

		expect( result.title ).toBe( 'Accordion (cf65)' );
		expect( result.editor ).toBe( 'Advanced' );
		expect( result.block ).toBe( 'Only one item open at a time' );
		expect( result.hero.title ).toBe( 'Hero with heading and button' );
		expect( result.hero.content ).toContain(
			'A clear statement about what you offer'
		);
	} );
} );
