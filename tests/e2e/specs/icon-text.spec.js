/**
 * Icon mit Text und Icon-Liste: Link, Typografie, Hover, Spalten, Nummern.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const slot = ( name ) =>
	`<span class="cf65-icon-slot"${
		name ? ` data-cf65-icon="${ name }"` : ''
	} aria-hidden="true"></span>`;
const label = ( id, attributes, link = '' ) =>
	`<!-- wp:cf65/icon-label ${ JSON.stringify( {
		uniqueId: id,
		icon: 'star',
		content: 'Los',
		...attributes,
	} ) } -->\n<div class="wp-block-cf65-icon-label cf65-block cf65-icon-label cf65-${ id }">${ link }${ slot(
		'star'
	) }<span class="cf65-icon-label__text">Los</span></div>\n<!-- /wp:cf65/icon-label -->`;
const item = ( content ) =>
	`<!-- wp:cf65/icon-list-item {"content":"${ content }"} -->\n<li class="wp-block-cf65-icon-list-item cf65-block cf65-icon-list-item">${ slot() }<span class="cf65-icon-list-item__text">${ content }</span></li>\n<!-- /wp:cf65/icon-list-item -->`;
const list = ( id, attributes ) => {
	const tag = attributes.ordered ? 'ol' : 'ul';
	return `<!-- wp:cf65/icon-list ${ JSON.stringify( {
		uniqueId: id,
		...attributes,
	} ) } -->\n<${ tag } class="wp-block-cf65-icon-list cf65-block cf65-icon-list cf65-${ id }">${ [
		'Eins',
		'Zwei',
		'Drei',
	]
		.map( item )
		.join( '\n\n' ) }</${ tag }>\n<!-- /wp:cf65/icon-list -->`;
};

test.describe( 'Icon mit Text und Icon-Liste: Einstellungen', () => {
	test( 'wirken im Frontend, auch bei Hover', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPage( {
			title: 'Icon-Texte',
			status: 'publish',
			content: [
				label(
					'u0500001',
					{
						linkUrl: '#ziel',
						iconPosition: { desktop: '1', mobile: '0' },
						gapResponsive: { desktop: '20px', mobile: '5px' },
						alignItems: { desktop: 'flex-end' },
						fontWeight: '700',
						textTransform: 'uppercase',
						textDecoration: 'underline',
						textColor: '#ff0000',
						textColorHover: '#00ff00',
						iconColor: '#0000ff',
						iconColorHover: '#ff00ff',
						iconRotateHover: '90deg',
						shapeColor: '#eeeeee',
						shapePadding: '8px',
						shapeRadius: '50%',
						shapeBorderWidth: { desktop: '2px' },
						shapeBorderColor: '#0000ff',
					},
					'<a class="cf65-icon-label__link" href="#ziel" aria-label="Los"></a>'
				),
				label( 'u0500002', {} ),
				list( 'u0500003', {
					columns: { desktop: '2', mobile: '1' },
					columnGap: { desktop: '30px' },
					gap: { desktop: '10px' },
					iconGapResponsive: { desktop: '12px' },
					iconColor: '#0000ff',
					iconColorHover: '#ff00ff',
					textColor2: '#00ff00',
					dividerStyle: 'dashed',
					dividerWidth: { desktop: '3px' },
					dividerColor: '#ff0000',
				} ),
				list( 'u0500004', {
					ordered: true,
					numberStyle: 'upper-roman',
					iconSize: { desktop: '30px' },
				} ),
				list( 'u0500005', {} ),
			].join( '\n\n' ),
		} );
		try {
			await page.setViewportSize( { width: 1280, height: 900 } );
			await page.goto( `/?page_id=${ id }` );
			const first = page.locator( '.cf65-u0500001' );
			const icon = first.locator( '.cf65-icon-slot' );
			const text = first.locator( '.cf65-icon-label__text' );
			const left = async ( locator ) => ( await locator.boundingBox() ).x;
			expect( await left( icon ) ).toBeGreaterThan( await left( text ) );
			await expect( first ).toHaveCSS( 'column-gap', '20px' );
			await expect( first ).toHaveCSS( 'align-items', /-end$/ );
			await expect( text ).toHaveCSS( 'font-weight', '700' );
			await expect( text ).toHaveCSS( 'text-transform', 'uppercase' );
			await expect( text ).toHaveCSS( 'color', 'rgb(255, 0, 0)' );
			await expect( icon ).toHaveCSS( 'color', 'rgb(0, 0, 255)' );
			await expect( icon ).toHaveCSS( 'padding', '8px' );
			await expect( icon ).toHaveCSS( 'border-radius', '50%' );
			await expect( icon ).toHaveCSS( 'border-width', '2px' );

			// Der Link bedeckt Icon und Text.
			const link = page.getByRole( 'link', { name: 'Los' } );
			const area = await first.boundingBox();
			expect( ( await link.boundingBox() ).width ).toBeCloseTo(
				area.width,
				0
			);
			await link.hover();
			await expect( text ).toHaveCSS( 'color', 'rgb(0, 255, 0)' );
			await expect( icon ).toHaveCSS( 'color', 'rgb(255, 0, 255)' );
			await expect( icon.locator( 'svg' ) ).toHaveCSS(
				'rotate',
				'90deg'
			);
			await link.click();
			await expect( page ).toHaveURL( /#ziel$/ );
			const plain = page.locator( '.cf65-u0500002 .cf65-icon-slot' );
			await expect( plain ).toHaveCSS( 'border-width', '0px' );

			const items = page.locator( '.cf65-u0500003 > li' );
			const box = ( n ) => items.nth( n ).boundingBox();
			expect( ( await box( 0 ) ).y ).toBeCloseTo( ( await box( 1 ) ).y );
			expect( ( await box( 2 ) ).y ).toBeGreaterThan(
				( await box( 0 ) ).y
			);
			await expect( items.nth( 0 ) ).toHaveCSS( 'column-gap', '12px' );
			for ( const n of [ 0, 2 ] ) {
				await expect( items.nth( n ) ).toHaveCSS(
					'border-bottom',
					'3px dashed rgb(255, 0, 0)'
				);
				await expect( items.nth( n ) ).toHaveCSS(
					'padding-bottom',
					'10px'
				);
			}
			await expect(
				items.nth( 0 ).locator( '.cf65-icon-list-item__text' )
			).toHaveCSS( 'background-image', /rgb\(0, 255, 0\)/ );
			// Hover wirkt pro Eintrag.
			await items.nth( 0 ).hover();
			await expect(
				items.nth( 0 ).locator( '.cf65-icon-slot' )
			).toHaveCSS( 'color', 'rgb(255, 0, 255)' );
			await expect(
				items.nth( 1 ).locator( '.cf65-icon-slot' )
			).toHaveCSS( 'color', 'rgb(0, 0, 255)' );

			const numbers = page.locator( 'ol.cf65-u0500004 > li' );
			await expect( numbers ).toHaveCount( 3 );
			await expect( numbers.locator( 'svg' ) ).toHaveCount( 0 );
			const marker = await numbers
				.nth( 1 )
				.locator( '.cf65-icon-slot' )
				.evaluate( ( node ) => {
					const style = window.getComputedStyle( node, '::before' );
					return [ style.content, style.fontSize ];
				} );
			expect( marker[ 0 ] ).toContain( 'upper-roman' );
			expect( marker[ 1 ] ).toBe( '30px' );

			const bare = page.locator( '.cf65-u0500005 > li' );
			await expect( bare.locator( 'svg' ) ).toHaveCount( 3 );
			await expect( bare.nth( 0 ) ).toHaveCSS( 'border-width', '0px' );
			await expect( bare.nth( 0 ) ).toHaveCSS( 'padding-bottom', '0px' );

			await page.setViewportSize( { width: 400, height: 800 } );
			expect( await left( icon ) ).toBeLessThan( await left( text ) );
			await expect( first ).toHaveCSS( 'column-gap', '5px' );
			expect( ( await box( 1 ) ).y ).toBeGreaterThan(
				( await box( 0 ) ).y
			);
			// Eine Spalte: keine Linie nach dem letzten Eintrag.
			await expect( items.nth( 2 ) ).toHaveCSS(
				'border-bottom-width',
				'0px'
			);
		} finally {
			await requestUtils.rest( {
				method: 'DELETE',
				path: `/wp/v2/pages/${ id }`,
				params: { force: true },
			} );
		}
	} );

	test( 'im Editor: Nummern einschalten, alten Abstand übernehmen', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		const sidebar = page.getByRole( 'region', {
			name: 'Editor settings',
		} );
		await editor.insertBlock( {
			name: 'cf65/icon-list',
			attributes: { iconGap: '10px' },
			innerBlocks: [
				{ name: 'cf65/icon-list-item', attributes: { content: 'A' } },
			],
		} );
		await editor.openDocumentSettingsSidebar();
		await expect(
			editor.canvas.locator( 'ul.cf65-icon-list .cf65-icon-slot svg' )
		).toHaveCount( 1 );
		await sidebar
			.getByRole( 'checkbox', { name: 'Nummerierte Liste' } )
			.check();
		await expect(
			editor.canvas.locator( 'ol.cf65-icon-list > li' )
		).toHaveCount( 1 );
		await expect(
			editor.canvas.locator( '.cf65-icon-list .cf65-icon-slot svg' )
		).toHaveCount( 0 );
		const gap = sidebar.getByRole( 'spinbutton', {
			name: 'Abstand Icon – Text',
		} );
		await expect( gap ).toHaveValue( '10' );
		await gap.fill( '14' );
		const [ block ] = await editor.getBlocks();
		expect( block.attributes ).toMatchObject( {
			ordered: true,
			iconGapResponsive: { desktop: '14px' },
		} );
		expect( block.attributes.iconGap ).toBeUndefined();
		expect( await editor.getEditedPostContent() ).toContain(
			'<ol class="'
		);
	} );
} );
