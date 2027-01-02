/**
 * Accordion und Tabs: Schrift der Titel, Hover, Lage des Icons, Breite.
 */
const { readFileSync } = require( 'node:fs' );
const { join } = require( 'node:path' );

const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

/**
 * Fixture mit zusätzlichen Stil-Attributen am äusseren Block.
 *
 * @param {string} name       Block.
 * @param {Object} attributes Attribute.
 * @return {string} Markup.
 */
const fixture = ( name, attributes ) =>
	readFileSync(
		join( __dirname, '../../fixtures/blocks', name, 'v1.html' ),
		'utf8'
	).replace(
		new RegExp( `^<!-- wp:cf65/${ name } ({.*?}) -->` ),
		( match, json ) =>
			`<!-- wp:cf65/${ name } ${ JSON.stringify( {
				...JSON.parse( json ),
				...attributes,
			} ) } -->`
	);

test.describe( 'Accordion und Tabs: Titel', () => {
	let id;
	test.afterEach( async ( { requestUtils } ) => {
		if ( id ) {
			await requestUtils.rest( {
				method: 'DELETE',
				path: `/wp/v2/pages/${ id }`,
				params: { force: true },
			} );
			id = undefined;
		}
	} );

	test( 'Blocksy: Text in Boxen ohne Rand des Themes, eigener Rand gilt', async ( {
		page,
		requestUtils,
	} ) => {
		const text = ( uniqueId, attributes = {} ) =>
			`<!-- wp:cf65/text ${ JSON.stringify( {
				uniqueId,
				content: 'Text',
				...attributes,
			} ) } -->\n<p class="wp-block-cf65-text cf65-block cf65-text cf65-${ uniqueId }">Text</p>\n<!-- /wp:cf65/text -->`;
		( { id } = await requestUtils.createPage( {
			title: 'Box',
			status: 'publish',
			content: `<!-- wp:cf65/card {"uniqueId":"rand0001"} -->
<div class="wp-block-cf65-card cf65-block cf65-card cf65-rand0001">${ text(
				'rand0002'
			) }

${ text( 'rand0003', { styleMarginBottom: { desktop: '33px' } } ) }</div>
<!-- /wp:cf65/card -->

<!-- wp:cf65/count-up {"uniqueId":"rand0004","number":"12"} -->
<p class="wp-block-cf65-count-up cf65-block cf65-count-up cf65-rand0004">12</p>
<!-- /wp:cf65/count-up -->

${ text( 'rand0005' ) }`,
		} ) );
		await page.goto( `/?page_id=${ id }` );
		// Die Regeln aus Blocksy.
		await page.addStyleTag( {
			content:
				':root { --theme-content-spacing: 24px } p { margin: 0; font: inherit } p { margin-block-end: var(--theme-content-spacing) }',
		} );
		const margin = ( key, value ) =>
			expect( page.locator( `.cf65-${ key }` ) ).toHaveCSS(
				'margin-bottom',
				value
			);
		await margin( 'rand0002', '0px' );
		await margin( 'rand0003', '33px' );
		// Ausserhalb einer Box bleibt die Vorgabe des Themes unverändert (den
		// Rand selbst bestimmt dort das Layout des Inhalts).
		const spacing = ( key ) =>
			page
				.locator( `.cf65-${ key }` )
				.evaluate( ( el ) =>
					window
						.getComputedStyle( el )
						.getPropertyValue( '--theme-content-spacing' )
				);
		expect( await spacing( 'rand0005' ) ).toBe( '24px' );
		expect( await spacing( 'rand0002' ) ).toBe( '0' );
		const size = await page
			.locator( '.cf65-rand0004' )
			.evaluate( ( el ) => [
				parseFloat( window.getComputedStyle( el ).fontSize ),
				parseFloat(
					window.getComputedStyle( el.parentElement ).fontSize
				),
			] );
		expect( size[ 0 ] ).toBeCloseTo( size[ 1 ] * 3, 0 );
	} );

	test( 'Regeln des Themes für Überschriften und Buttons gelten nicht', async ( {
		page,
		requestUtils,
	} ) => {
		( { id } = await requestUtils.createPage( {
			title: 'Rand',
			status: 'publish',
			content: fixture( 'accordion', {} ) + fixture( 'tabs', {} ),
		} ) );
		await page.goto( `/?page_id=${ id }` );
		// Wie im Theme Blocksy.
		await page.addStyleTag( {
			content:
				':is(.is-layout-flow, .is-layout-constrained) :where(h2, h3) { margin-block-end: 20px } button { padding: 0; border: none }',
		} );
		await expect(
			page.locator( '.cf65-accordion-item__title' ).first()
		).toHaveCSS( 'margin-bottom', '0px' );
		const tab = page.locator( '.cf65-tabs__tab' ).first();
		await expect( tab ).not.toHaveCSS( 'padding-left', '0px' );
		await expect( tab ).toHaveCSS( 'border-bottom-width', '2px' );
	} );

	test( 'Schrift, Hover, Icon und Breite im Frontend', async ( {
		page,
		requestUtils,
	} ) => {
		( { id } = await requestUtils.createPage( {
			title: 'Titel',
			status: 'publish',
			content: [
				fixture( 'accordion', {
					titleSize: { desktop: '30px' },
					titleWeight: '300',
					titleHoverColor: '#ff0000',
					titleHoverBackground: '#00ff00',
					iconSide: '-1',
				} ),
				fixture( 'tabs', {
					orientation: 'horizontal',
					tabSize: { desktop: '25px' },
					tabWeight: '900',
					tabHoverColor: '#0000ff',
					tabFill: '1 1 0%',
					tabRadius: '8px',
				} ).replace( ' is-vertical', '' ),
			].join( '\n\n' ),
		} ) );
		await page.setViewportSize( { width: 1280, height: 900 } );
		await page.goto( `/?page_id=${ id }` );

		const summary = page.locator( '.cf65-accordion-item__summary' ).first();
		const title = summary.locator( '.cf65-accordion-item__title' );
		await expect( title ).toHaveCSS( 'font-size', '30px' );
		await expect( title ).toHaveCSS( 'font-weight', '300' );
		const icon = await summary.locator( '.cf65-icon-slot' ).boundingBox();
		expect( icon.x ).toBeLessThan( ( await title.boundingBox() ).x );
		await summary.hover();
		await expect( summary ).toHaveCSS( 'color', 'rgb(255, 0, 0)' );
		await expect( summary ).toHaveCSS(
			'background-color',
			'rgb(0, 255, 0)'
		);

		const list = page.locator( '.cf65-tabs__list' ).first();
		const tabs = list.locator( '.cf65-tabs__tab' );
		await expect( tabs.first() ).toHaveCSS( 'font-size', '25px' );
		await expect( tabs.first() ).toHaveCSS( 'font-weight', '900' );
		await expect( tabs.first() ).toHaveCSS(
			'border-radius',
			'8px 8px 0px 0px'
		);
		const last = await tabs.last().boundingBox();
		const whole = await list.boundingBox();
		expect(
			Math.abs( last.x + last.width - whole.x - whole.width )
		).toBeLessThan( 2 );
		await tabs.last().hover();
		await expect( tabs.last() ).toHaveCSS( 'color', 'rgb(0, 0, 255)' );
	} );

	test( 'Ohne Angaben bleibt das Aussehen', async ( {
		page,
		requestUtils,
	} ) => {
		( { id } = await requestUtils.createPage( {
			title: 'Titel',
			status: 'publish',
			content: [
				'<!-- wp:heading {"level":2} --><h2 class="wp-block-heading">Vergleich</h2><!-- /wp:heading -->',
				fixture( 'accordion', {} ),
				fixture( 'tabs', {} ),
			].join( '\n\n' ),
		} ) );
		await page.goto( `/?page_id=${ id }` );
		const weight = await page
			.getByRole( 'heading', { name: 'Vergleich' } )
			.evaluate(
				( element ) => window.getComputedStyle( element ).fontWeight
			);
		await expect(
			page.locator( 'h2.cf65-accordion-item__title' ).first()
		).toHaveCSS( 'font-weight', weight );
		await expect( page.locator( '.cf65-tabs__tab' ).first() ).toHaveCSS(
			'border-radius',
			'0px'
		);
	} );
} );
