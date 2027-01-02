// @vitest-environment jsdom

/**
 * Stackable → cf65: Zuordnung der Attribute, Inhalte aus dem HTML, fremde
 * Blöcke, Hinweise. Alle Inhalte sind erfunden.
 */
import * as blocksApi from '@wordpress/blocks';
import { createElement, RawHTML } from '@wordpress/element';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { convertCss } from '../../advanced/custom-css';
import { registerDefinitions } from '../../blocks/definitions';
import { analyse, buildBlocks, buildMarkup, hash, hasForeign } from '../build';
import { add, color, length } from '../values';

const { getBlockType, parse, registerBlockType, serialize } = blocksApi;

beforeAll( () => {
	registerDefinitions( blocksApi );
	registerBlockType( 'core/missing', {
		apiVersion: 3,
		title: 'Missing',
		category: 'text',
		attributes: {
			originalName: { type: 'string' },
			originalUndelimitedContent: { type: 'string' },
			originalContent: { type: 'string', source: 'raw' },
		},
		supports: { html: false, className: false, customClassName: false },
		edit: () => null,
		save: ( { attributes } ) =>
			createElement( RawHTML, null, attributes.originalContent ),
	} );
	blocksApi.setUnregisteredTypeHandlerName( 'core/missing' );
} );

const block = ( name, attributes, html = '' ) =>
	`<!-- wp:stackable/${ name } ${ JSON.stringify(
		attributes
	) } -->${ html }<!-- /wp:stackable/${ name } -->`;
const text = ( attributes = {}, content = 'Text' ) =>
	block(
		'text',
		attributes,
		`<div class="stk-block"><p class="stk-block-text__text">${ content }</p></div>`
	);
const column = ( attributes, inner, after = '' ) =>
	block(
		'column',
		attributes,
		`<div class="stk-block"><div class="stk-column-wrapper">${ inner }</div>${ after }</div>`
	);
const columns = ( attributes, ...inner ) =>
	block( 'columns', attributes, `<div>${ inner.join( '' ) }</div>` );

/**
 * Wandelt um und prüft, was immer gelten muss.
 *
 * @param {string} markup  Markup.
 * @param {string} [theme] Theme der Website.
 * @return {{blocks: Object[], first: Object, notes: Object[], markup: string}} Ergebnis.
 */
function convert( markup, theme ) {
	const result = analyse( markup, theme );
	const blocks = buildBlocks( result.nodes );
	const check = ( list ) =>
		list.forEach( ( { name, attributes, innerBlocks } ) => {
			if ( name.startsWith( 'cf65/' ) ) {
				const known = getBlockType( name ).attributes;
				for ( const key of Object.keys( attributes ) ) {
					expect( known ).toHaveProperty( key );
				}
				const css = convertCss( 'abcd1234', attributes.customCss );
				expect( css.ignored ).toEqual( [] );
			}
			check( innerBlocks );
		} );
	check( blocks );
	const output = serialize( blocks );
	const valid = ( list ) =>
		list.forEach( ( item ) => {
			expect( [ item.name, item.isValid ] ).toEqual( [
				item.name,
				true,
			] );
			valid( item.innerBlocks );
		} );
	valid( parse( output ) );
	return { ...result, blocks, first: blocks[ 0 ], markup: output };
}

describe( 'Werte', () => {
	it( 'Längen: Einheit, Variablen, Ungültiges', () => {
		expect( length( 20 ) ).toBe( '20px' );
		expect( length( '45.00000000000001', '%' ) ).toBe( '45%' );
		expect( length( 0 ) ).toBe( '0' );
		expect( length( '' ) ).toBeUndefined();
		expect( length( 'var(--stk--preset--spacing--30, 0.67rem)' ) ).toBe(
			'0.67rem'
		);
		expect( length( 'var(--theme-gap, 10px)' ) ).toBe( 'var(--theme-gap)' );
		expect( length( 'expression(1)' ) ).toBeUndefined();
	} );

	it( 'Farben: Theme-Variablen bleiben, Stackable-Variablen nicht', () => {
		expect( color( 'var(--theme-palette-color-1, #4E5544)' ) ).toBe(
			'var(--theme-palette-color-1)'
		);
		expect( color( 'var(--stk-color, #fff)' ) ).toBe( '#fff' );
		expect( color( '#ffffffc7' ) ).toBe( '#ffffffc7' );
		expect( color( 'red;}' ) ).toBeUndefined();
	} );

	it( 'Summen', () => {
		expect( add( '12px', '12px' ) ).toBe( '24px' );
		expect( add( '0', '1rem' ) ).toBe( '1rem' );
		expect( add( '1rem', '12px' ) ).toBe( 'calc(1rem + 12px)' );
	} );

	it( 'Kennung ist stabil', () => {
		expect( hash( '<svg/>' ) ).toMatch( /^[0-9a-f]{16}$/ );
		expect( hash( '<svg/>' ) ).toBe( hash( '<svg/>' ) );
		expect( hash( '<svg/>' ) ).not.toBe( hash( '<svg />' ) );
	} );
} );

describe( 'Texte', () => {
	it( 'Text mit Einstellungen pro Gerät', () => {
		const { first, notes } = convert(
			text(
				{
					fontSize: '24',
					fontSizeTablet: 20,
					fontWeight: '600',
					contentAlign: 'center',
					textColor1: '#ff0000',
					blockMargin: { top: '', bottom: 40 },
					opacity: 0.5,
					hideMobile: true,
				},
				'Hallo <strong>Welt</strong>'
			)
		);
		expect( first.name ).toBe( 'cf65/text' );
		expect( first.attributes ).toMatchObject( {
			content: 'Hallo <strong>Welt</strong>',
			fontSize: { desktop: '24px', tablet: '20px' },
			fontWeight: '600',
			textAlign: { desktop: 'center' },
			textColor: '#ff0000',
			styleMarginBottom: { desktop: '40px' },
			styleOpacity: '0.5',
			cf65Hide: [ 'mobile' ],
		} );
		expect( notes ).toEqual( [] );
	} );

	it( 'Überschrift: Ebene aus dem HTML, Anker, als <p> wird Text', () => {
		const heading = ( tag ) =>
			convert(
				block(
					'heading',
					{ textTag: tag },
					`<div class="stk-block" id="start"><${ tag } class="stk-block-heading__text">Titel</${ tag }></div>`
				)
			).first;
		expect( heading( 'h5' ) ).toMatchObject( {
			name: 'cf65/heading',
			attributes: { level: 5, content: 'Titel', anchor: 'start' },
		} );
		expect( heading( 'p' ).name ).toBe( 'cf65/text' );
	} );

	it( 'Schatten, Versatz und Ebene werden Einstellungen', () => {
		const { attributes } = convert(
			text( {
				blockShadow: '0px 10px 30px #0000000d',
				positionNum: { top: -30, right: '', bottom: '', left: '' },
				positionNumMobile: { top: 0, right: '', bottom: '', left: '' },
				zIndex: 2,
				overflow: 'visible',
			} )
		).first;
		expect( attributes ).toMatchObject( {
			styleShadow: '0px 10px 30px #0000000d',
			styleOffsetTop: { desktop: '-30px', mobile: '0' },
			styleZIndex: { desktop: '2' },
			styleOverflow: 'visible',
		} );
		expect( attributes.customCss ).toBeUndefined();
	} );
} );

describe( 'Spalten', () => {
	it( 'Standardabstand zwischen Spalten, 0 bei einer einzelnen', () => {
		const two = convert(
			columns( {}, column( {}, text() ), column( {}, text() ) )
		).first;
		expect( two.name ).toBe( 'cf65/columns' );
		expect( two.innerBlocks ).toHaveLength( 2 );
		expect( two.attributes.gap ).toEqual( {
			desktop: '24px',
			mobile: '16px',
		} );
		const one = convert( columns( {}, column( {}, text() ) ) ).first;
		expect( one.attributes.gap ).toEqual( { desktop: '0' } );
	} );

	it( 'Spalten mit Hintergrund stossen aneinander', () => {
		const { first } = convert(
			columns(
				{},
				column(
					{ hasBackground: true, blockBackgroundColor: '#111111' },
					text()
				),
				column( {}, text() )
			)
		);
		expect( first.attributes.gap ).toEqual( { desktop: '0' } );
		expect( first.innerBlocks[ 0 ].attributes ).toMatchObject( {
			backgroundColor: '#111111',
			padding: { desktop: '36px', mobile: '24px' },
		} );
	} );

	it( 'Hintergrundbild mit Farbschicht', () => {
		const attributes = {
			hasBackground: true,
			blockBackgroundColor: '#000000',
			blockBackgroundMediaUrl: 'https://example.com/a.jpg',
			blockBackgroundMediaId: 7,
			align: 'full',
			blockHeight: '100',
			blockHeightUnit: 'vh',
		};
		const { attributes: result } = convert(
			columns( attributes, column( {}, text() ) )
		).first;
		expect( result ).toMatchObject( {
			align: 'full',
			minHeight: { desktop: '100vh' },
			styleBackgroundImage: { url: 'https://example.com/a.jpg', id: 7 },
			styleOverlayColor: '#000000',
			styleOverlayOpacity: '0.5',
		} );
		expect( result.contentWidth ).toEqual( {
			desktop: 'var(--cf65-content-size)',
		} );
		expect( result.customCss ).toBeUndefined();
		const none = convert(
			columns(
				{ ...attributes, blockBackgroundTintStrength: 0 },
				column( {}, text() )
			)
		).first.attributes;
		expect( none.styleOverlayColor ).toBeUndefined();
	} );

	it( 'verschiedene Seiten eines Rahmens', () => {
		const { attributes } = convert(
			columns(
				{},
				column(
					{
						blockBorderType: 'solid',
						blockBorderColor: '#333333',
						blockBorderWidth: {
							top: 0,
							right: 1,
							bottom: 0,
							left: 0,
						},
						blockBorderWidthMobile: {
							top: 0,
							right: 0,
							bottom: 2,
							left: 0,
						},
					},
					text()
				)
			)
		).first.innerBlocks[ 0 ];
		expect( attributes ).toMatchObject( {
			styleBorderStyle: 'solid',
			styleBorderWidthRight: { desktop: '1px', mobile: '0' },
			styleBorderWidthBottom: { desktop: '0', mobile: '2px' },
		} );
		expect( attributes ).not.toHaveProperty( 'styleBorderWidthTop' );
		expect( attributes.customCss ).toBeUndefined();
	} );

	it( 'Seiten, Ecken und Ausrichtung werden Einstellungen', () => {
		const attributes = convert(
			columns(
				{ rowGap: 10, columnJustify: 'center' },
				column(
					{
						hasBackground: true,
						blockPadding: {
							top: 10,
							right: 20,
							bottom: 30,
							left: 40,
						},
						blockBorderRadius2: {
							top: 5,
							right: 6,
							bottom: 7,
							left: 8,
						},
						columnAlign: 'center',
						innerBlockAlign: 'flex-end',
						innerBlockJustify: 'center',
					},
					text()
				)
			)
		).first;
		expect( attributes.attributes ).toMatchObject( {
			rowGap: { desktop: '10px' },
			justifyContent: { desktop: 'center' },
		} );
		expect( attributes.innerBlocks[ 0 ].attributes ).toMatchObject( {
			paddingTop: { desktop: '10px' },
			paddingRight: { desktop: '20px' },
			paddingBottom: { desktop: '30px' },
			paddingLeft: { desktop: '40px' },
			styleBorderRadiusTopLeft: '5px',
			styleBorderRadiusTopRight: '6px',
			styleBorderRadiusBottomRight: '8px',
			styleBorderRadiusBottomLeft: '7px',
			alignSelf: { desktop: 'center' },
			justifyContent: { desktop: 'flex-end' },
			alignItems: { desktop: 'center' },
		} );
	} );

	it( 'Blöcke nebeneinander', () => {
		const { attributes } = convert(
			columns(
				{},
				column( { innerBlockOrientation: 'horizontal' }, text() )
			)
		).first.innerBlocks[ 0 ];
		expect( attributes ).toMatchObject( {
			innerDirection: 'row',
			innerGap: { desktop: '24px', mobile: '16px' },
			justifyContent: { desktop: 'space-evenly' },
		} );
		expect( attributes.customCss ).toBeUndefined();
	} );

	it( 'Umbruch auf dem Tablet', () => {
		const { first } = convert(
			columns(
				{},
				column( { columnWidth: 40, columnWidthTablet: 100 }, text() ),
				column( { columnWidth: 60, columnWidthTablet: 100 }, text() )
			)
		);
		expect( first.attributes.perRow ).toEqual( { tablet: '1' } );
		expect( first.attributes.customCss ).toBeUndefined();
		expect( first.innerBlocks[ 0 ].attributes.width ).toEqual( {
			desktop: '40%',
		} );
	} );

	it( 'zwei pro Zeile auf Tablet und Handy, Hintergrund bei Hover', () => {
		const one = column(
			{
				columnWidth: 25,
				columnWidthTablet: 50,
				columnWidthMobile: 50,
				hasBackground: true,
				blockBackgroundColor: '#111111',
				blockBackgroundColorHover: '#222222',
			},
			text()
		);
		const { first } = convert( columns( {}, one, one, one, one ) );
		expect( first.attributes.perRow ).toEqual( {
			tablet: '2',
			mobile: '2',
		} );
		const { attributes } = first.innerBlocks[ 0 ];
		expect( attributes ).toMatchObject( {
			width: { desktop: '25%' },
			backgroundColor: '#111111',
			backgroundColorHover: '#222222',
		} );
		expect( attributes.customCss ).toBeUndefined();
	} );

	it( 'ungleiche Breiten brechen um, danach wieder nebeneinander', () => {
		const { first } = convert(
			columns(
				{},
				column( { columnWidth: 100, columnWidthTablet: 30 }, text() ),
				column( { columnWidth: 60, columnWidthTablet: 70 }, text() )
			)
		);
		expect( first.attributes.perRow ).toBeUndefined();
		expect( first.attributes.wrap ).toEqual( {
			desktop: 'wrap',
			tablet: 'nowrap',
			mobile: 'wrap',
		} );
		expect( first.attributes.gapMode ).toBe( 'include' );
		expect( first.innerBlocks[ 1 ].attributes.customCss ).toBeUndefined();
	} );

	it( 'Abstand zählt in ungleiche Breiten, Rand der Spalten auch aussen', () => {
		const NONE = { top: 0, right: 0, bottom: 0, left: 0 };
		const two = [ column( {}, text() ), column( {}, text() ) ];
		const pair = ( gap, a, b ) =>
			convert(
				columns(
					{ columnGap: gap },
					column( { columnWidth: a, columnSpacing: NONE }, text() ),
					column( { columnWidth: b, columnSpacing: NONE }, text() )
				)
			).first.attributes.gapMode;
		expect( pair( 300, 40, 60 ) ).toBe( 'include' );
		expect( pair( 300, 50, 50 ) ).toBeUndefined();
		expect( pair( 0, 40, 60 ) ).toBeUndefined();

		const { first } = convert( columns( {}, ...two ) );
		expect( first.attributes ).toMatchObject( {
			gap: { desktop: '24px', mobile: '16px' },
			stylePaddingBlock: { desktop: '12px', mobile: '8px' },
			stylePaddingInline: { desktop: '12px', mobile: '8px' },
		} );
		// Mit begrenzter Inhaltsbreite zählt der Rand zum Inhalt.
		const full = convert( columns( { align: 'full' }, ...two ) ).first;
		expect( full.attributes.stylePaddingInline ).toBeUndefined();
		expect( full.innerBlocks[ 0 ].attributes.padding ).toEqual( {
			desktop: '12px',
			mobile: '8px',
		} );
	} );

	it( 'eigener Rand der Spalte oben und unten bleibt', () => {
		const { first } = convert(
			columns(
				{},
				column( { blockMargin: { top: '', bottom: -90 } }, text() ),
				column( {}, text() )
			)
		);
		expect( first.innerBlocks[ 0 ].attributes.styleMarginBottom ).toEqual( {
			desktop: '-90px',
		} );
		expect(
			first.innerBlocks[ 1 ].attributes.styleMarginBottom
		).toBeUndefined();
	} );

	it( 'Link der Spalte wird übernommen, Beschriftung aus dem Text', () => {
		const link = ( href, target = '' ) =>
			`<a class="stk-link stk-block-link" href="${ href }"${ target } aria-hidden="true"></a>`;
		const { first, notes } = convert(
			columns(
				{},
				column(
					{},
					text( {}, 'Zur <strong>Karte</strong>' ),
					link( '/karte/', ' target="_blank"' )
				)
			)
		);
		expect( first.innerBlocks[ 0 ].attributes ).toMatchObject( {
			linkUrl: '/karte/',
			linkNewTab: true,
			linkLabel: 'Zur Karte',
		} );
		expect(
			first.innerBlocks[ 0 ].innerBlocks[ 0 ].attributes.content
		).toBe( 'Zur <strong>Karte</strong>' );
		expect( notes ).toEqual( [] );

		const bad = 'javascript:alert(1)';
		const refused = convert(
			columns( {}, column( {}, text(), link( bad ) ) )
		);
		expect( refused.first.innerBlocks[ 0 ].attributes ).not.toHaveProperty(
			'linkUrl'
		);
		expect( refused.notes ).toEqual( [
			{ block: 'stackable/column', type: 'link', value: bad },
		] );
	} );

	it( 'Links von Bild und Icon werden übernommen', () => {
		const { blocks, notes } = convert(
			block(
				'image',
				{ imageUrl: 'https://example.com/b.jpg' },
				'<div><a class="stk-link" href="/bild/"><figure><img src="https://example.com/b.jpg" alt="Ein Bild"/></figure></a></div>'
			) +
				block(
					'icon',
					{ icon: '<svg viewBox="0 0 1 1"><path d="M0 0h1"/></svg>' },
					'<div><a class="stk-link" href="/icon/" target="_blank"></a></div>'
				)
		);
		expect( blocks[ 0 ].attributes.linkUrl ).toBe( '/bild/' );
		expect( blocks[ 1 ].attributes ).toMatchObject( {
			linkUrl: '/icon/',
			linkNewTab: true,
		} );
		expect( notes ).toEqual( [] );
	} );

	it( 'Icon: Hover, Umriss, Drehung, Deckkraft und Verlauf ohne eigenes CSS', () => {
		const icon = '<svg viewBox="0 0 1 1"><path d="M0 0h1"/></svg>';
		const { blocks, notes } = convert(
			block( 'icon', {
				icon,
				shapeColor1: '#111111',
				shapeColor1Hover: '#222222',
				shapeOutlineWidth: { top: 2, right: 2, bottom: 2, left: 2 },
				shapeOutlineColor: '#333333',
				shapeOutlineColorHover: '#444444',
				iconRotation: 45,
				iconRotationHover: 0,
				iconOpacity: 0.5,
				iconOpacityHover: 1,
			} ) +
				block( 'icon', {
					icon,
					iconColorType: 'gradient',
					iconColor1: '#ff0000',
					iconColor2: '#0000ff',
					iconColorGradientDirection: 300,
				} ) +
				block( 'icon', { icon, shapeOutlineWidth: { top: 2 } } )
		);
		expect( notes ).toEqual( [] );
		expect( blocks[ 0 ].attributes ).toMatchObject( {
			shapeColorHover: '#222222',
			shapeBorderStyle: 'solid',
			shapeBorderWidth: { desktop: '2px' },
			shapeBorderColor: '#333333',
			shapeBorderColorHover: '#444444',
			iconRotate: '45deg',
			iconRotateHover: '0deg',
			iconOpacity: '0.5',
			iconOpacityHover: '1',
		} );
		expect( blocks[ 1 ].attributes.iconGradient ).toEqual( {
			from: '#ff0000',
			to: '#0000ff',
			angle: 30,
		} );
		// Stackable zeigt einen Umriss nur mit Breite an allen Seiten.
		expect( blocks[ 2 ].attributes ).not.toHaveProperty(
			'shapeBorderStyle'
		);
		blocks.forEach( ( { attributes } ) =>
			expect( attributes.customCss ).toBeUndefined()
		);
	} );

	it( 'Icon-Button in der Button-Gruppe', () => {
		const icon = '<svg viewBox="0 0 1 1"><path d="M0 0h1"/></svg>';
		const html =
			'<div><a class="stk-link stk-button" href="/a/" target="_blank" aria-label="Weiter"></a></div>';
		const { first, notes } = convert(
			block(
				'button-group',
				{},
				block( 'icon-button', { icon }, html ) +
					block(
						'icon-button',
						{
							icon,
							iconSize: 20,
							iconColor1: '#111111',
							iconColor1Hover: '#222222',
							buttonBackgroundColor: '#333333',
							buttonBackgroundColorHover: '#444444',
							buttonBorderType: 'solid',
							buttonBorderColor: '#555555',
							buttonBorderRadius: 0,
							buttonPadding: {
								top: 1,
								right: 2,
								bottom: 1,
								left: 2,
							},
							buttonHoverEffect: 'lift',
							iconRotationHover: 90,
						},
						html
					)
			)
		);
		expect( notes ).toEqual( [] );
		const [ plain, styled ] = first.innerBlocks;
		expect( plain.name ).toBe( 'cf65/icon-button' );
		expect( plain.attributes ).toMatchObject( {
			label: 'Weiter',
			url: '/a/',
			opensInNewTab: true,
			padding: '12px',
			borderRadius: '50%',
			size: { desktop: '1em' },
			color: '#ffffff',
			backgroundColor: '#008de4',
		} );
		expect( styled.attributes ).toMatchObject( {
			size: { desktop: '20px' },
			color: '#111111',
			colorHover: '#222222',
			backgroundColor: '#333333',
			backgroundColorHover: '#444444',
			borderStyle: 'solid',
			borderWidth: { desktop: '1px' },
			borderColor: '#555555',
			borderRadius: '0',
			paddingTop: { desktop: '1px' },
			paddingRight: { desktop: '2px' },
			hoverEffect: 'translateY(-4px)',
			iconRotateHover: '90deg',
		} );
		expect( styled.attributes.customCss ).toBeUndefined();
	} );

	it( 'Icon mit Text: Typografie, Hover, Form und Link', () => {
		const svg = '<svg viewBox="0 0 1 1"><path d="M0 0h1"/></svg>';
		const { first, notes } = convert(
			block(
				'icon-label',
				{ iconGap2: 10, iconGap2Mobile: 4 },
				block(
					'icon',
					{
						icon: svg,
						iconColor1Hover: '#111111',
						shapeColor1: '#222222',
						shapePadding: 8,
						shapeBorderRadius: 50,
						iconRotation: 90,
					},
					'<div><a class="stk-link" href="/ziel/"></a></div>'
				) +
					block(
						'heading',
						{
							fontSize: 20,
							fontWeight: '700',
							textTransform: 'uppercase',
							textColor1Hover: '#333333',
						},
						'<div class="stk-block"><h4 class="stk-block-heading__text">Anruf</h4></div>'
					)
			)
		);
		expect( notes ).toEqual( [] );
		expect( first.name ).toBe( 'cf65/icon-label' );
		expect( first.attributes ).toMatchObject( {
			content: 'Anruf',
			gapResponsive: { desktop: '10px', mobile: '4px' },
			iconColorHover: '#111111',
			shapeColor: '#222222',
			shapePadding: '8px',
			shapeRadius: '50%',
			iconRotate: '90deg',
			linkUrl: '/ziel/',
			fontSize: { desktop: '20px' },
			fontWeight: '700',
			textTransform: 'uppercase',
			textColorHover: '#333333',
		} );
		expect( first.attributes.customCss ).toBeUndefined();
	} );

	it( 'Icon-Liste mit Icons, Spalten und Trennlinien', () => {
		const svg = '<svg viewBox="0 0 1 1"><path d="M0 0h1"/></svg>';
		const item = ( content, attributes = {}, inner = '' ) =>
			block(
				'icon-list-item',
				attributes,
				`<li><div><span class="stk-block-icon-list-item__text">${ content }</span></div>${ inner }</li>`
			);
		const { blocks, notes } = convert(
			block(
				'icon-list',
				{
					icon: svg,
					iconSize: 20,
					iconGap: 6,
					rowGap: 10,
					columns: 2,
					columnsMobile: 1,
					markerColor: '#111111',
					markerColorHover: '#222222',
					listItemBorderStyle: 'dashed',
					listItemBorderWidth: 2,
					listItemBorderColor: '#333333',
					iconVerticalAlignment: 'flex-start',
					fontSize: 18,
				},
				item( 'Eins' ) + item( 'Zwei', { icon: svg } )
			) +
				block(
					'icon-list',
					{ ordered: true, listType: 'upper-roman' },
					item( 'Erstens', { ordered: true } )
				)
		);
		expect( notes ).toEqual( [] );
		const [ icons, numbers ] = blocks;
		expect( icons.name ).toBe( 'cf65/icon-list' );
		expect( icons.attributes ).toMatchObject( {
			iconSize: { desktop: '20px' },
			iconGapResponsive: { desktop: '6px' },
			gap: { desktop: '5px' },
			columns: { desktop: '2', mobile: '1' },
			columnGap: { desktop: '16px' },
			iconColor: '#111111',
			iconColorHover: '#222222',
			dividerStyle: 'dashed',
			dividerWidth: { desktop: '2px' },
			dividerColor: '#333333',
			alignItems: { desktop: 'flex-start' },
			fontSize: { desktop: '18px' },
		} );
		expect( icons.attributes.ordered ).toBe( false );
		expect(
			icons.innerBlocks.map( ( { attributes } ) => attributes.content )
		).toEqual( [ 'Eins', 'Zwei' ] );
		expect( icons.innerBlocks[ 1 ].attributes.icon ).toBe(
			icons.attributes.icon
		);
		expect( numbers.attributes ).toMatchObject( {
			ordered: true,
			numberStyle: 'upper-roman',
			iconSize: { desktop: '16px' },
			alignItems: { desktop: 'center' },
		} );

		// Verschachtelte Listen kann cf65 nicht abbilden.
		const nested = convert(
			block(
				'icon-list',
				{},
				item( 'Eins', {}, block( 'icon-list', {}, item( 'Darunter' ) ) )
			)
		);
		expect( nested.notes ).toEqual( [
			{ block: 'stackable/icon-list', type: 'unsupported' },
		] );
	} );

	it( 'Count Up: Typografie, Hintergrund und Dauer ohne eigenes CSS', () => {
		const html =
			'<div class="stk-block"><div class="stk-block-count-up__text">1\'200+</div></div>';
		const { blocks, notes } = convert(
			block(
				'count-up',
				{
					duration: 2500,
					fontSize: 60,
					fontWeight: '300',
					lineHeight: 1.2,
					textColor1: '#111111',
					textColor1Hover: '#222222',
					hasBackground: true,
					blockBackgroundColor: '#eeeeee',
				},
				html
			) + block( 'count-up', {}, html )
		);
		expect( notes ).toEqual( [] );
		expect( blocks[ 0 ].attributes ).toMatchObject( {
			number: "1'200+",
			duration: 2.5,
			numberSize: { desktop: '60px' },
			numberColor: '#111111',
			textColorHover: '#222222',
			fontWeight: '300',
			lineHeight: { desktop: '1.2' },
			styleBackgroundColor: '#eeeeee',
		} );
		expect( blocks[ 1 ].attributes ).toMatchObject( {
			duration: 1,
			numberSize: { desktop: '48px' },
		} );
		blocks.forEach( ( { attributes } ) =>
			expect( attributes.customCss ).toBeUndefined()
		);
	} );

	it( 'Video Popup: Bild, Play-Button und Optionen', () => {
		const svg = '<svg viewBox="0 0 30 30"><path d="M1 1"/></svg>';
		const popup = ( attributes, image, icon, label = 'Play Video' ) =>
			block(
				'video-popup',
				{
					videoLink: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
					...attributes,
				},
				`<div class="stk-block-video-popup"><div aria-label="${ label }">${ block(
					'icon',
					{ icon: svg, ...icon }
				) }${ block( 'image', image ) }</div></div>`
			);
		const { blocks, notes } = convert(
			popup(
				{ videoLoop: true, videoDownload: false },
				{
					imageUrl: 'https://example.org/bild.jpg',
					imageId: 5,
					imageWidthAttribute: 900,
					imageHeightAttribute: 800,
					imageOverlayColor: '#000000',
					imageOverlayOpacity: 0.5,
					imageZoomHover: 1.1,
				},
				{
					iconSize: 28,
					iconSizeTablet: 20,
					iconColor1Hover: '#111111',
					shapeColor1: '#ffb700',
					shapeColor1Hover: '#222222',
					shapePadding: 25,
					shapeBorderRadius: 10,
				},
				'Rundgang'
			) +
				popup(
					{},
					{ imageWidth: 78, imageHeight: 78 },
					{ shapeBorderRadius: 200 }
				)
		);
		expect( notes ).toEqual( [] );
		const [ first, second ] = blocks.map( ( item ) => item.attributes );
		expect( first ).toMatchObject( {
			label: 'Rundgang',
			videoLoop: true,
			videoDownload: false,
			videoFullscreen: true,
			buttonOnly: false,
			imageId: 5,
			width: 900,
			previewRatio: { desktop: 'auto' },
			overlayColor: '#000000',
			overlayOpacity: '0.5',
			zoomHover: '1.1',
			iconSize: { desktop: '28px', tablet: '20px' },
			playSizeResponsive: { desktop: '78px', tablet: '70px' },
			playColorHover: '#111111',
			playBackground: '#ffb700',
			playBackgroundHover: '#222222',
			playRadius: '10%',
		} );
		expect( first.icon ).toMatch( /^custom-/ );
		expect( second ).toMatchObject( {
			label: 'Video abspielen',
			buttonOnly: true,
			textAlign: { desktop: 'center' },
			playSizeResponsive: { desktop: '36px' },
			playBackground: 'transparent',
		} );
		expect( second.playRadius ).toBeUndefined();
		[ first, second ].forEach( ( { customCss } ) =>
			expect( customCss ).toBeUndefined()
		);
	} );

	it( 'Ausrichtung gilt für die Kindblöcke', () => {
		const { first } = convert(
			columns( {}, column( { contentAlign: 'right' }, text() ) )
		);
		expect(
			first.innerBlocks[ 0 ].innerBlocks[ 0 ].attributes.textAlign
		).toEqual( { desktop: 'right' } );
	} );
} );

describe( 'Typografie und Breite', () => {
	it( 'werden Einstellungen statt eigenem CSS', () => {
		const { first, notes } = convert(
			text( {
				lineHeight: 1.4,
				lineHeightMobile: 1.2,
				letterSpacing: -0.5,
				textTransform: 'uppercase',
				fontFamily: 'Serif',
				textColor1: '#111111',
				textColorType: 'gradient',
				textColor2: '#222222',
				textGradientDirection: 45,
				blockWidth: 600,
				blockWidthTablet: 400,
				blockHorizontalAlign: 'center',
			} )
		);
		expect( notes ).toEqual( [] );
		expect( first.attributes ).toMatchObject( {
			lineHeight: { desktop: '1.4', mobile: '1.2' },
			letterSpacing: '-0.5px',
			textTransform: 'uppercase',
			fontFamily: 'var(--cf65-font-serif)',
			textColor: '#111111',
			textColor2: '#222222',
			textGradientAngle: '45deg',
			styleMaxWidth: { desktop: '600px', tablet: '400px' },
			styleBlockAlign: 'auto',
		} );
		expect( first.attributes.customCss ).toBeUndefined();
	} );

	it( 'feste Zeilenhöhe und Abstand pro Gerät bleiben eigenes CSS', () => {
		const { lineHeight, letterSpacing, customCss } = convert(
			text( {
				lineHeight: 30,
				lineHeightUnit: 'px',
				letterSpacing: 2,
				letterSpacingMobile: 1,
			} )
		).first.attributes;
		expect( lineHeight ).toBeUndefined();
		expect( letterSpacing ).toBeUndefined();
		expect( customCss ).toContain( 'line-height: 30px;' );
		expect( customCss ).toContain( 'letter-spacing: 2px;' );
	} );
} );

describe( 'Weitere Blöcke', () => {
	it( 'Button-Gruppe mit Kontur-Button', () => {
		const button = block(
			'button',
			{
				className: 'is-style-ghost eigene-klasse',
				buttonBorderColor: '#ffffff',
				textColor1: '#ffffff',
			},
			'<div><a class="stk-link stk-button" href="/kontakt/" target="_blank"><span class="stk-button__inner-text">Los</span></a></div>'
		);
		const { first } = convert(
			block(
				'button-group',
				{ contentAlign: 'center' },
				`<div>${ button }</div>`
			)
		);
		expect( first ).toMatchObject( {
			name: 'cf65/button-group',
			attributes: { justify: { desktop: 'center' } },
		} );
		const { attributes } = first.innerBlocks[ 0 ];
		expect( attributes ).toMatchObject( {
			content: 'Los',
			url: '/kontakt/',
			opensInNewTab: true,
			backgroundColor: 'transparent',
			className: 'eigene-klasse',
		} );
		expect( attributes ).toMatchObject( {
			borderStyle: 'solid',
			borderWidth: { desktop: '2px' },
			borderColor: '#ffffff',
		} );
		expect( attributes.customCss ).toBeUndefined();
	} );

	it( 'Button: Icon, Rahmen, Ecken, Abstände und Hover-Effekt ohne eigenes CSS', () => {
		const { first, notes } = convert(
			block(
				'button',
				{
					icon: '<svg viewBox="0 0 10 10"><path d="M0 0h10v10z"/></svg>',
					iconPosition: 'right',
					iconSize: 18,
					iconGap: 6,
					iconColor1: '#0f0e17',
					iconColor1Hover: '#ffffff',
					buttonBorderType: 'dashed',
					buttonBorderWidth: { top: 1, right: 2, bottom: 3, left: 4 },
					buttonBorderColor: '#111111',
					buttonBorderColorHover: '#222222',
					buttonBorderRadius2: {
						top: 1,
						right: 2,
						bottom: 3,
						left: 4,
					},
					buttonPadding: { top: 1, right: 2, bottom: 3, left: 4 },
					buttonHoverEffect: 'lift',
				},
				'<div><a class="stk-link stk-button" href="/a/"><span class="stk-button__inner-text">Los</span></a></div>'
			)
		);
		expect( notes ).toEqual( [] );
		expect( first.attributes ).toMatchObject( {
			iconPosition: 'row-reverse',
			iconSize: { desktop: '18px' },
			iconGap: '6px',
			iconColor: '#0f0e17',
			iconColorHover: '#ffffff',
			borderStyle: 'dashed',
			borderWidthTop: { desktop: '1px' },
			borderWidthLeft: { desktop: '4px' },
			borderColor: '#111111',
			borderColorHover: '#222222',
			borderRadiusTopLeft: '1px',
			borderRadiusTopRight: '2px',
			borderRadiusBottomLeft: '3px',
			borderRadiusBottomRight: '4px',
			paddingTop: { desktop: '1px' },
			paddingLeft: { desktop: '4px' },
			hoverEffect: 'translateY(-4px)',
		} );
		expect( first.attributes.icon ).toBeTruthy();
		expect( first.attributes.customCss ).toBeUndefined();
	} );

	it( 'Bild', () => {
		const { first } = convert(
			block(
				'image',
				{
					imageUrl: 'https://example.com/b.jpg',
					imageId: 9,
					imageWidthAttribute: 800,
					imageHeightAttribute: 600,
					imageWidth: 50,
				},
				'<div><figure><img src="https://example.com/b.jpg" alt="Ein Bild"/></figure></div>'
			)
		);
		expect( first ).toMatchObject( {
			name: 'cf65/image',
			attributes: {
				id: 9,
				url: 'https://example.com/b.jpg',
				alt: 'Ein Bild',
				width: 800,
				height: 600,
				imageWidth: { desktop: '50%' },
			},
		} );
	} );

	it( 'Bild: Zuschnitt, Zoom, Farbschicht, Lightbox und Hintergrund ohne eigenes CSS', () => {
		const { first, notes } = convert(
			block(
				'image',
				{
					imageUrl: 'https://example.com/b.jpg',
					imageHeight: 120,
					imageFocalPoint: { x: 0.25, y: 0.8 },
					imageZoomHover: 1.5,
					imageOverlayColor: '#000000',
					imageOverlayBlendMode: 'multiply',
					imageHasLightbox: true,
					imageBorderRadius2: {
						top: 4,
						right: 0,
						bottom: 0,
						left: 0,
					},
					blockBorderRadius2: {
						top: 8,
						right: 8,
						bottom: 8,
						left: 8,
					},
					hasBackground: true,
					blockBackgroundColor: '#242a24',
					blockPadding: { top: 30, right: 30, bottom: 0, left: 30 },
				},
				'<div><figure><img src="https://example.com/b.jpg" alt=""/></figure></div>'
			)
		);
		expect( notes ).toEqual( [] );
		expect( first.attributes ).toMatchObject( {
			imageHeight: { desktop: '120px' },
			focalX: { desktop: '25%' },
			focalY: { desktop: '80%' },
			zoomHover: '1.5',
			overlayColor: '#000000',
			overlayOpacity: '0.3',
			overlayBlend: 'multiply',
			lightbox: true,
			borderRadiusTopLeft: '4px',
			borderRadiusBottomLeft: '0',
			styleBorderRadius: '8px',
			styleBackgroundColor: '#242a24',
			stylePaddingTop: { desktop: '30px' },
			stylePaddingInline: { desktop: '30px' },
		} );
		expect( first.attributes.customCss ).toBeUndefined();
	} );

	it( 'Icons: gleiches SVG nur einmal', () => {
		const icon = block(
			'icon',
			{
				icon: '<svg viewBox="0 0 1 1"><path d="M0 0h1"/></svg>',
				iconSize: 20,
			},
			'<div></div>'
		);
		const { icons, blocks } = convert( icon + icon );
		const names = Object.keys( icons );
		expect( names ).toHaveLength( 1 );
		expect( names[ 0 ] ).toMatch( /^custom-stackable-[0-9a-f]{16}$/ );
		expect( blocks[ 1 ].attributes ).toMatchObject( {
			icon: names[ 0 ],
			size: { desktop: '20px' },
		} );
	} );

	it( 'Karussell: Folien statt Spalten', () => {
		const { first, notes } = convert(
			block(
				'carousel',
				{ carouselType: 'fade', slidesToShow: 2 },
				`<div>${ column( {}, text() ) }${ column( {}, text() ) }</div>`
			)
		);
		expect( first.name ).toBe( 'cf65/carousel' );
		expect( first.innerBlocks.map( ( { name } ) => name ) ).toEqual( [
			'cf65/carousel-slide',
			'cf65/carousel-slide',
		] );
		expect( notes ).toEqual( [] );
		// Vorgaben von Stackable: wechselt von selbst, Pfeile auf dem Inhalt.
		expect( first.attributes ).toMatchObject( {
			transition: 'fade',
			autoplay: true,
			dragScroll: true,
			arrowPosition: 'sides',
			arrowBackground: '#ffffff',
			arrowOpacity: '0.9',
			dotStyle: 'solid',
			dotActiveWidth: '30px',
			controlsOffset: { desktop: '12px' },
		} );
		expect( first.attributes ).not.toHaveProperty( 'slidesToShow' );
		expect( first.attributes ).not.toHaveProperty( 'autoplaySpeed' );
		expect( first.attributes ).not.toHaveProperty( 'arrowIcon' );
	} );

	it( 'Karussell: mehrere Folien, eigene Zeiten, Pfeile und Punkte', () => {
		const { first, notes, icons } = convert(
			block(
				'carousel',
				{
					slidesToShow: 3,
					slidesToShowMobile: 1,
					slideColumnGap: 10,
					autoplay: false,
					arrowPosition: 'outside',
					arrowAlign: 'flex-end',
					arrowWidth: 50,
					arrowButtonColor: '#123456',
					showArrowsOnMobile: false,
					dotsStyle: 'outline',
					dotsSize: 12,
					dotsJustify: 'flex-start',
				},
				`<div>${ column(
					{ columnMinHeight: 1, blockHeight: 300 },
					text()
				) }<div class="stk-block-carousel__buttons"><button class="stk-block-carousel__button__next"><svg data-icon="star" viewBox="0 0 1 1"><path d="M0 0h1"/></svg></button></div></div>`
			)
		);
		expect( first.attributes ).toMatchObject( {
			slidesToShow: { desktop: '3', mobile: '1' },
			gap: { desktop: '10px' },
			loop: true,
			arrowPosition: 'outside',
			arrowAlign: { desktop: 'flex-end' },
			arrowSize: { desktop: '50px' },
			arrowBackground: '#123456',
			arrowIcon: Object.keys( icons )[ 0 ],
			hideArrowsMobile: true,
			dotSize: '12px',
			controlsAlign: { desktop: 'flex-start' },
		} );
		expect( first.attributes.autoplay ).toBe( false );
		expect( first.attributes ).not.toHaveProperty( 'dotStyle' );
		expect( first.attributes ).not.toHaveProperty( 'transition' );
		const [ slide ] = first.innerBlocks;
		expect( slide.attributes.minHeight ).toEqual( { desktop: '300px' } );
		expect( slide.attributes.customCss ).toBeUndefined();
		expect( notes ).toEqual( [
			{
				block: 'stackable/column',
				type: 'attribute',
				value: 'columnMinHeight',
			},
		] );
	} );

	it( 'Karussell: ausgeschaltete Bedienung und eigene Zeit', () => {
		const { first } = convert(
			block(
				'carousel',
				{ showArrows: false, showDots: false, autoplaySpeed: 2500 },
				`<div>${ column( {}, text() ) }</div>`
			)
		);
		expect( first.attributes ).toMatchObject( {
			showArrows: false,
			showDots: false,
			autoplay: true,
			autoplaySpeed: '2.5',
		} );
	} );

	it( 'Horizontal Scroller: Spalten bleiben gültig verschachtelt', () => {
		const { first } = convert(
			block(
				'horizontal-scroller',
				{ horizontalScrollerColumnWidth: 170, scrollbarHeight: 1 },
				`<div>${ column( {}, text() ) }</div>`
			)
		);
		expect( first.attributes ).toMatchObject( {
			snap: 'center',
			snapType: 'mandatory',
			scrollbar: 'none',
			dragScroll: true,
		} );
		expect( first.attributes.scrollbarSize ).toBeUndefined();
		expect( first.attributes.customCss ).toBeUndefined();
		expect( first.attributes.itemWidth ).toEqual( { desktop: '170px' } );
		expect( first.innerBlocks[ 0 ].name ).toBe( 'cf65/columns' );
		expect( first.innerBlocks[ 0 ].innerBlocks[ 0 ].name ).toBe(
			'cf65/column'
		);
	} );
} );

describe( 'Karte', () => {
	const card = ( attributes, inner = text(), after = '' ) =>
		convert(
			block(
				'card',
				attributes,
				`<div class="stk-block-card stk-block"><div class="stk-container"><img class="stk-block-card__image" src="/bild.jpg" alt="Alt"/><div class="stk-block-card__content">${ inner }</div>${ after }</div></div>`
			)
		);

	it( 'Bild oben, Vorgaben des Containers', () => {
		const { first, notes } = card( {
			imageUrl: '/bild.jpg',
			imageId: 7,
			imageZoomHover: 1.2,
			containerPadding: { top: 20, right: 30, bottom: 20, left: 30 },
			contentAlign: 'center',
		} );
		expect( first.name ).toBe( 'cf65/card' );
		expect( notes ).toEqual( [] );
		expect( first.attributes ).toMatchObject( {
			mediaPosition: 'top',
			styleBackgroundColor: '#ffffff',
			styleShadow: '0px 4px 24px #0000000a',
			stylePaddingTop: { desktop: '20px' },
			stylePaddingLeft: { desktop: '30px' },
			gap: { desktop: '0' },
		} );
		expect( first.innerBlocks.map( ( { name } ) => name ) ).toEqual( [
			'cf65/image',
			'cf65/text',
		] );
		expect( first.innerBlocks[ 0 ].attributes ).toMatchObject( {
			url: '/bild.jpg',
			id: 7,
			alt: 'Alt',
			imageHeight: { desktop: '300px' },
			zoomHover: '1.2',
		} );
	} );

	it( 'Bild links, eigene Farben und Link über die Karte', () => {
		const { first, notes } = card(
			{
				className: 'is-style-horizontal',
				imageUrl: '/bild.jpg',
				imageWidth: 200,
				containerBackgroundColor: '#123456',
				containerShadow: 'none',
			},
			text( {}, 'Zum Angebot' ),
			'<a class="stk-block-link stk--transparent-overlay" href="/angebot/"></a>'
		);
		expect( notes ).toEqual( [] );
		expect( first.attributes ).toMatchObject( {
			mediaPosition: 'left',
			mediaWidth: { desktop: '200px' },
			styleBackgroundColor: '#123456',
			linkUrl: '/angebot/',
			linkLabel: 'Zum Angebot',
		} );
		expect( first.attributes ).not.toHaveProperty( 'styleShadow' );
		expect( first.innerBlocks[ 0 ].attributes ).not.toHaveProperty(
			'imageHeight'
		);
	} );
} );

describe( 'Hero', () => {
	const hero = ( attributes, after = '' ) =>
		convert(
			block(
				'hero',
				attributes,
				`<div class="stk-block-hero stk-block"><div class="stk-block-hero__content stk-container">${ text() }</div>${ after }</div>`
			)
		);

	it( 'Vorgaben von Stackable', () => {
		const { first, notes } = hero( {} );
		expect( first.name ).toBe( 'cf65/hero' );
		expect( notes ).toEqual( [] );
		expect( first.attributes ).toMatchObject( {
			minHeight: { desktop: '500px' },
			contentWidth: { desktop: '100%' },
			gap: { desktop: '0' },
			styleBackgroundColor: '#ffffff',
			styleShadow: '0px 4px 24px #0000000a',
			stylePaddingBlock: { desktop: '32px', mobile: '24px' },
			stylePaddingInline: { desktop: '32px', mobile: '24px' },
		} );
		expect( first.innerBlocks[ 0 ].name ).toBe( 'cf65/text' );
	} );

	it( 'Bild pro Gerät, Lage, Fixierung und Verlauf als Farbschicht', () => {
		const { first, notes } = hero( {
			align: 'full',
			containerHeight: 80,
			containerHeightUnit: 'vh',
			containerVerticalAlign: 'flex-end',
			containerBackgroundMediaUrl: '/gross.jpg',
			containerBackgroundMediaId: 5,
			containerBackgroundMediaUrlMobile: '/klein.jpg',
			containerBackgroundMediaIdMobile: 6,
			containerBackgroundPosition: 'top right',
			containerBackgroundPositionMobile: 'center center',
			containerBackgroundSize: 'custom',
			containerBackgroundCustomSize: 60,
			containerFixedBackground: true,
			containerBackgroundImageBlendMode: 'multiply',
			containerBackgroundColorType: 'gradient',
			containerBackgroundColor:
				'linear-gradient(135deg,rgba(0,0,0,0.9) 0%,#ff0000 100%)',
			containerBackgroundTintStrength: 7,
			containerBackgroundTintStrengthHover: 3,
		} );
		expect( notes ).toEqual( [] );
		expect( first.attributes ).toMatchObject( {
			align: 'full',
			minHeight: { desktop: '80vh' },
			verticalAlign: { desktop: 'flex-end' },
			contentWidth: { desktop: 'var(--cf65-content-size)' },
			styleBackgroundImage: { url: '/gross.jpg', id: 5 },
			styleBackgroundImages: { mobile: { url: '/klein.jpg', id: 6 } },
			styleBackgroundFocusX: { desktop: '100%', mobile: '50%' },
			styleBackgroundFocusY: { desktop: '0%', mobile: '50%' },
			styleBackgroundWidth: { desktop: '60%' },
			styleBackgroundAttachment: { desktop: 'fixed', tablet: 'scroll' },
			styleBackgroundBlend: 'multiply',
			overlayColor: 'rgba(0,0,0,0.9)',
			overlayColor2: '#ff0000',
			overlayAngle: '135deg',
			overlayOpacity: '0.7',
			overlayOpacityHover: '0.3',
		} );
		expect( first.attributes ).not.toHaveProperty(
			'styleBackgroundColor2'
		);
	} );

	it( 'Video mit Vorschaubild und Link', () => {
		const { first, notes } = hero(
			{
				containerBackgroundMediaUrl: 'https://example.com/film.mp4',
				containerBackgroundMediaId: 8,
				containerBackgroundMediaThumbnailUrl: '/standbild.jpg',
			},
			'<a class="stk-block-link" href="/angebot/"></a>'
		);
		expect( notes ).toEqual( [] );
		expect( first.attributes ).toMatchObject( {
			cf65BackgroundVideo: {
				url: 'https://example.com/film.mp4',
				id: 8,
			},
			styleBackgroundImage: { url: '/standbild.jpg' },
			linkUrl: '/angebot/',
		} );
	} );

	it( 'Hintergrund und Container: Box im Abschnitt', () => {
		const { first, notes } = hero( {
			hasBackground: true,
			blockBackgroundColorType: 'gradient',
			blockBackgroundColor: 'linear-gradient(90deg,#111111,#222222)',
			blockHeight: 600,
			containerBackgroundColor: '#eeeeee',
			containerWidth: 500,
			containerHorizontalAlign: 'flex-start',
			containerBorderRadius: 12,
			containerShadow: 'none',
		} );
		expect( notes ).toEqual( [] );
		expect( first.attributes ).toMatchObject( {
			minHeight: { desktop: '600px' },
			horizontalAlign: { desktop: 'flex-start' },
			contentWidth: { desktop: '500px' },
			styleBackgroundColor: '#111111',
			styleBackgroundColor2: '#222222',
			styleBackgroundAngle: '90deg',
			contentBackground: '#eeeeee',
			contentBorderRadius: '12px',
			contentPaddingBlock: { desktop: '32px', mobile: '24px' },
		} );
		expect( first.attributes ).not.toHaveProperty( 'contentShadow' );
		expect( first.attributes ).not.toHaveProperty( 'styleBorderRadius' );
	} );

	it( 'meldet Verläufe mit mehr als zwei Farben', () => {
		const { notes } = hero( {
			containerBackgroundColorType: 'gradient',
			containerBackgroundColor: 'linear-gradient(0deg,#111,#222,#333)',
		} );
		expect( notes.map( ( { value } ) => value ) ).toEqual( [
			'containerBackgroundColor',
		] );
	} );
} );

describe( 'Horizontal Scroller', () => {
	it( 'übernimmt Scrollbalken, Höhe, Einzug und Spaltenabstand', () => {
		const { first, notes } = convert(
			block(
				'horizontal-scroller',
				{
					columnSpacing: 20,
					horizontalScrollerHeight: 240,
					horizontalScrollerLeftOffset: 30,
					horizontalScrollerLeftOffsetMobile: 10,
					horizontalScrollerSnap: 'none',
					showScrollbar: true,
					scrollbarHeight: 6,
					scrollbarThumbColor: '#ff0000',
					scrollbarThumbRadius: 3,
				},
				`<div>${ column( {}, text() ) }</div>`
			)
		);
		expect( notes ).toEqual( [] );
		expect( first.attributes ).toMatchObject( {
			snap: 'none',
			trackHeight: { desktop: '240px' },
			startOffset: { desktop: '30px', mobile: '10px' },
			scrollbarColor: '#ff0000',
			scrollbarTrackColor: '#eeeeee',
			scrollbarSize: '6px',
			scrollbarRadius: '3px',
		} );
		expect( first.attributes.snapType ).toBeUndefined();
		expect( first.attributes.scrollbar ).toBeUndefined();
		expect( first.attributes.customCss ).toBeUndefined();
	} );
} );

describe( 'Was nicht umgewandelt wird', () => {
	const shortcode =
		'<!-- wp:shortcode -->\n[formular id="1"]\n<!-- /wp:shortcode -->';

	it( 'fremde Blöcke bleiben, auch in Spalten', () => {
		const { markup, count } = convert(
			columns( {}, column( {}, shortcode + text() ) )
		);
		expect( markup ).toContain( shortcode );
		expect( hasForeign( markup ) ).toBe( false );
		expect( count ).toBe( 3 );
	} );

	it( 'Stackable in einem fremden Block', () => {
		const { markup } = convert(
			`<!-- wp:group {"metadata":{"name":"A -- <b> & \\"c\\""}} --><div class="wp-block-group">${ text() }</div><!-- /wp:group -->`
		);
		expect( markup ).toContain( '<!-- wp:group {"metadata":{"name":"A ' );
		expect( markup ).toContain( '\\u002d\\u002d \\u003cb\\u003e \\u0026' );
		expect( markup ).toContain( '<div class="wp-block-group">' );
		expect( markup ).toContain( '<!-- wp:cf65/text' );
	} );

	it( 'unbekannte Stackable-Blöcke bleiben samt Inhalt', () => {
		const source = block( 'accordion', {}, `<div>${ text() }</div>` );
		const { markup, notes, count } = convert( source );
		expect( markup ).toContain( 'wp:stackable/accordion' );
		expect( markup ).toContain( 'wp:stackable/text' );
		expect( count ).toBe( 0 );
		expect( notes ).toEqual( [
			{ block: 'stackable/accordion', type: 'unsupported' },
		] );
	} );

	it( 'unbekannte Einstellungen werden gemeldet', () => {
		expect( convert( text( { neueOption: 'x' } ) ).notes ).toEqual( [
			{
				block: 'stackable/text',
				type: 'attribute',
				value: 'neueOption',
			},
		] );
	} );

	it( 'gefährliche Werte kommen nicht durch', () => {
		const { first } = convert(
			text( {
				textColor1: 'red;}body{display:none',
				fontSize: 'url(//example.com)',
			} )
		);
		expect( first.attributes.textColor ).toBeUndefined();
		expect( first.attributes.fontSize ).toBeUndefined();
	} );
} );

describe( 'Leere Überreste', () => {
	it( 'nur Textblöcke ohne Text gelten als leer', () => {
		const empty = text( {}, '<style>.a{color:red}</style>&nbsp;<br>' );
		const spacer = block( 'spacer', {}, '<div></div>' );
		expect( analyse( empty + empty ).empty ).toBe( true );
		expect( analyse( empty + text() ).empty ).toBe( false );
		expect( analyse( empty + spacer ).empty ).toBe( false );
		expect( analyse( columns( {}, column( {}, empty ) ) ).empty ).toBe(
			false
		);
	} );
} );

describe( 'Sammelumwandlung ohne Editor', () => {
	afterAll( () =>
		blocksApi.setUnregisteredTypeHandlerName( 'core/missing' )
	);

	it( 'gültige Blöcke mit eigener ID, Fremdes bleibt Zeichen für Zeichen', () => {
		const foreign = [
			'<!-- wp:paragraph {"className":"a\\u002d\\u002db"} -->\n<p class="a--b">Davor &amp; <br>danach</p>\n<!-- /wp:paragraph -->',
			'<!-- wp:fremd/block {"x":{"y":[1,"\\u003cb\\u003e"]}} -->\n<div onclick="x">\n\n<!-- wp:fremd/leer /-->\n\n</div>\n<!-- /wp:fremd/block -->',
			'<p>Klassischer Text</p>',
		];
		const inside =
			'<!-- wp:shortcode -->\n[gerichte]\n<!-- /wp:shortcode -->';
		const markup = buildMarkup(
			analyse(
				[
					foreign[ 0 ],
					columns( {}, column( {}, text() + inside + text() ) ),
					foreign[ 1 ],
					foreign[ 2 ],
				].join( '\n\n' )
			).nodes
		);
		blocksApi.setUnregisteredTypeHandlerName( 'core/missing' );

		for ( const part of [ ...foreign, inside ] ) {
			expect( markup ).toContain( part );
		}
		expect( hasForeign( markup ) ).toBe( false );
		expect( markup ).not.toContain( 'cf65-convert' );
		const ids = [ ...markup.matchAll( /"uniqueId":"([a-z0-9]{8})"/g ) ].map(
			( match ) => match[ 1 ]
		);
		expect( new Set( ids ).size ).toBe( 4 );
		const [ result ] = parse( markup ).filter(
			( { name } ) => name === 'cf65/columns'
		);
		expect( result.isValid ).toBe( true );
		expect( result.innerBlocks[ 0 ].isValid ).toBe( true );
		expect(
			result.innerBlocks[ 0 ].innerBlocks.map( ( { name } ) => name )
		).toEqual( [ 'cf65/text', 'core/missing', 'cf65/text' ] );
	} );

	it( 'dynamische Blöcke bleiben erhalten', () => {
		const markup = buildMarkup(
			analyse(
				block(
					'countdown',
					{},
					'<div data-stk-countdown-date="2027-06-01T09:30" data-stk-countdown-type="dueDate"></div>'
				) + block( 'table-of-contents', {}, '<nav></nav>' )
			).nodes
		);
		blocksApi.setUnregisteredTypeHandlerName( 'core/missing' );
		expect( markup ).toContain( '"date":"2027-06-01T09:30"' );
		expect( markup ).toMatch(
			/<!-- wp:cf65\/table-of-contents [^\n]+\/-->/
		);
	} );
} );

describe( 'Boxen', () => {
	const box = ( name, attributes, inner = text(), after = '' ) =>
		convert(
			block(
				name,
				attributes,
				`<div class="stk-block-${ name } stk-block"><div class="stk-container">${ inner }</div>${ after }</div>`
			)
		);

	it.each( [
		[ 'call-to-action', 'cf65/call-to-action' ],
		[ 'pricing-box', 'cf65/pricing-box' ],
		[ 'team-member', 'cf65/card' ],
		[ 'testimonial', 'cf65/card' ],
	] )( '%s: Vorgaben des Containers', ( name, target ) => {
		const { first, notes } = box( name, {
			containerHeight: 300,
			containerBackgroundColorHover: '#123456',
		} );
		expect( first.name ).toBe( target );
		expect( notes ).toEqual( [] );
		expect( first.attributes ).toMatchObject( {
			styleBackgroundColor: '#ffffff',
			styleShadow: '0px 4px 24px #0000000a',
			stylePaddingBlock: { desktop: '32px', mobile: '24px' },
			minHeight: { desktop: '300px' },
			gap: { desktop: '0' },
		} );
		expect( first.attributes.styleBorderWidth ).toBe(
			name === 'pricing-box' ? '0' : undefined
		);
		expect( first.innerBlocks[ 0 ].attributes.textAlign ).toEqual( {
			desktop: 'center',
		} );
	} );

	it( 'Icon-Box: ohne Container keine Fläche, Link über die ganze Box', () => {
		const { first, notes } = box(
			'icon-box',
			{},
			text( {}, 'Mehr' ),
			'<a class="stk-block-link stk--transparent-overlay" href="/mehr/"></a>'
		);
		expect( notes ).toEqual( [] );
		expect( first.name ).toBe( 'cf65/icon-box' );
		expect( first.attributes ).toMatchObject( {
			linkUrl: '/mehr/',
			linkLabel: 'Mehr',
			textAlign: { desktop: 'left' },
			stylePaddingBlock: { desktop: '0' },
			stylePaddingInline: { desktop: '0' },
		} );
		expect( first.attributes ).not.toHaveProperty( 'styleBackgroundColor' );
		expect( first.attributes ).not.toHaveProperty( 'styleShadow' );
	} );

	it( 'Call to Action: volle Breite', () => {
		const { first } = box( 'call-to-action', { align: 'full' } );
		expect( first.attributes.align ).toBe( 'full' );
	} );

	it( 'Preis: Rappen gehören zum Betrag, Zeitraum bleibt eigen', () => {
		const price = ( last ) =>
			convert(
				block(
					'price',
					{},
					`<div class="stk-block-price stk-block">${ text(
						{},
						'CHF'
					) }${ text( { textColor1: '#ff0000' }, '99' ) }${ text(
						{},
						last
					) }</div>`
				)
			);
		expect( price( '.50' ).first ).toMatchObject( {
			name: 'cf65/price',
			attributes: {
				currency: 'CHF',
				amount: '99.50',
				amountColor: '#ff0000',
				amountSize: { desktop: '56px' },
			},
		} );
		expect( price( '/Monat' ).first.attributes ).toMatchObject( {
			amount: '99',
			period: '/Monat',
		} );
		expect( price( '/Monat' ).notes ).toEqual( [] );
	} );

	it( 'Preis mit anderem Aufbau bleibt unverändert', () => {
		const { notes } = convert(
			block(
				'price',
				{},
				`<div class="stk-block-price stk-block">${ text() }</div>`
			)
		);
		expect( notes ).toContainEqual( {
			block: 'stackable/price',
			type: 'unsupported',
		} );
	} );
} );

describe( 'Feature und Reihenfolge der Spalten', () => {
	const two = [ column( {}, text() ), column( {}, text() ) ];
	const order = ( { first } ) =>
		first.innerBlocks.map( ( { attributes } ) => attributes.order );
	const feature = ( attributes ) =>
		convert(
			block(
				'feature',
				attributes,
				`<div class="stk-block-feature">${ two.join( '' ) }</div>`
			)
		);

	it( 'Feature: mobil steht die zweite Spalte oben', () => {
		const result = feature( { className: 'is-style-default' } );
		expect( result.first.name ).toBe( 'cf65/columns' );
		expect( result.notes ).toEqual( [] );
		expect( order( result ) ).toEqual( [
			{ mobile: '2' },
			{ mobile: '1' },
		] );
		expect( order( feature( {} ) ) ).toEqual( [ undefined, undefined ] );
	} );

	it( 'Feature mit Container: Fläche, Schatten und Innenabstand', () => {
		const { first, notes } = feature( {
			hasContainer: true,
			containerBackgroundColor: '#123456',
		} );
		expect( notes ).toEqual( [] );
		expect( first.attributes ).toMatchObject( {
			styleBackgroundColor: '#123456',
			styleShadow: '0px 4px 24px #0000000a',
			// Samt dem Rand der Spalten (12px, mobil 8px).
			stylePaddingBlock: { desktop: '44px', mobile: '32px' },
		} );
		expect(
			feature( { hasContainer: true } ).first.attributes
				.styleBackgroundColor
		).toBe( '#ffffff' );
	} );

	it( 'Feature-Raster wird zu Spalten', () => {
		const { first, notes } = convert(
			block(
				'feature-grid',
				{ columnGap: 20 },
				`<div>${ two.join( '' ) }</div>`
			)
		);
		expect( first.name ).toBe( 'cf65/columns' );
		expect( notes ).toEqual( [] );
		expect(
			first.innerBlocks[ 0 ].innerBlocks[ 0 ].attributes.textAlign
		).toEqual( { desktop: 'center' } );
	} );

	it( 'Spalten: Reihenfolge pro Gerät, ungültige entfällt', () => {
		const arranged = ( attributes ) =>
			order( convert( columns( attributes, ...two ) ) );
		expect( arranged( { columnArrangementTablet: '2,1' } ) ).toEqual( [
			{ tablet: '2' },
			{ tablet: '1' },
		] );
		expect(
			arranged( {
				columnArrangementTablet: '2,1',
				columnArrangementMobile: '1,2',
			} )
		).toEqual( [
			{ tablet: '2', mobile: '1' },
			{ tablet: '1', mobile: '2' },
		] );
		for ( const wrong of [ '1,2', '2,2', '3,1', '2', 'x,y' ] ) {
			expect( arranged( { columnArrangementMobile: wrong } ) ).toEqual( [
				undefined,
				undefined,
			] );
		}
	} );
} );

describe( 'Accordion, Tabs, Zeitleiste und kleine Blöcke', () => {
	const heading = ( content, attributes = {} ) =>
		block(
			'heading',
			attributes,
			`<div class="stk-block"><h4 class="stk-block-heading__text">${ content }</h4></div>`
		);
	const icon = block(
		'icon',
		{},
		'<div class="stk-block-icon"><span class="stk--inner-svg"><svg viewBox="0 0 1 1"><path d="M0 0h1"/></svg></span></div>'
	);
	const accordion = ( title, attributes = {}, head = {}, reverse = false ) =>
		block(
			'accordion',
			attributes,
			`<details class="stk-block-accordion">${ column(
				{
					htmlTag: 'summary',
					className:
						'stk--container-small stk-block-accordion__heading',
					...head,
				},
				block(
					'icon-label',
					{},
					`<div>${
						reverse
							? icon + heading( title )
							: heading( title ) + icon
					}</div>`
				)
			) }${ column(
				{ className: 'stk-block-accordion__content' },
				text( {}, `Inhalt ${ title }` )
			) }</details>`
		);

	it( 'Accordion: gleiche Nachbarn werden ein Block', () => {
		const { blocks, notes } = convert(
			accordion( 'Eins', { startOpen: true } ) +
				accordion( 'Zwei' ) +
				accordion( 'Drei', { onlyOnePanelOpen: true } )
		);
		expect( notes ).toEqual( [] );
		expect( blocks.map( ( { name } ) => name ) ).toEqual( [
			'cf65/accordion',
			'cf65/accordion',
		] );
		const [ first ] = blocks;
		expect( first.attributes ).toMatchObject( {
			titleLevel: 4,
			iconSize: { desktop: '16px' },
			gap: { desktop: '24px', mobile: '16px' },
		} );
		expect(
			first.innerBlocks.map( ( { attributes } ) => [
				attributes.title,
				attributes.open,
			] )
		).toEqual( [
			[ 'Eins', true ],
			[ 'Zwei', false ],
		] );
		expect(
			first.innerBlocks[ 1 ].innerBlocks[ 0 ].attributes
		).toMatchObject( { content: 'Inhalt Zwei' } );
		expect( blocks[ 1 ].attributes.exclusive ).toBe( true );
	} );

	it( 'Accordion: Container um den Titel, Icon davor', () => {
		const { first } = convert(
			accordion(
				'Eins',
				{},
				{ hasContainer: true, containerBackgroundColor: '#123456' },
				true
			)
		);
		expect( first.attributes ).toMatchObject( {
			titleBackground: '#123456',
			titlePadding: { desktop: '16px' },
			iconSide: '-1',
		} );
		expect( first.innerBlocks[ 0 ].attributes.styleShadow ).toBe(
			'0px 4px 24px #0000000a'
		);
	} );

	const tabs = ( labels, panels, attributes = {} ) =>
		block(
			'tabs',
			attributes,
			`<div class="stk-block-tabs">${ block(
				'tab-labels',
				labels,
				'<div></div>'
			) }${ block(
				'tab-content',
				{},
				`<div>${ panels.join( '' ) }</div>`
			) }</div>`
		);
	const two = { tabLabels: [ { label: 'Eins' }, { label: 'Zwei' } ] };

	it( 'Tabs: Beschriftungen, Farben und offener Reiter', () => {
		const { first, notes } = convert(
			tabs(
				{
					...two,
					blockShadow: 'inset 0px -1px 0px 0px rgba(0,0,0, 0.1)',
					tabBorderType: 'solid',
					tabBorderColor: 'transparent',
					tabBorderWidth: { top: 0, right: 0, bottom: 2, left: 0 },
					activeTabBorderColor: '#000000',
					tabTextColor1: '#999999',
					activeTabTextColor: '#000000',
					fullWidth: true,
				},
				[
					column( {}, text( {}, 'A' ) ),
					column( {}, text( {}, 'B' ) ),
				],
				{ initialTabOpen: '2', tabOrientation: 'vertical' }
			)
		);
		expect( notes ).toEqual( [] );
		expect( first.name ).toBe( 'cf65/tabs' );
		expect( first.attributes ).toMatchObject( {
			orientation: 'vertical',
			activeTab: 1,
			tabFill: '1 1 0%',
			tabColor: '#999999',
			activeColor: '#000000',
			indicatorColor: '#000000',
			borderColor: '#0000001a',
			tabPadding: { desktop: '12px' },
		} );
		expect(
			first.innerBlocks.map( ( tab ) => [
				tab.attributes.title,
				tab.innerBlocks[ 0 ].attributes.content,
			] )
		).toEqual( [
			[ 'Eins', 'A' ],
			[ 'Zwei', 'B' ],
		] );
	} );

	it( 'Tabs ohne Inhalt bleiben unverändert', () => {
		expect( convert( tabs( two, [] ) ).notes ).toContainEqual( {
			block: 'stackable/tabs',
			type: 'unsupported',
		} );
	} );

	it( 'Zeitleiste: Einträge zusammen, Datum als Untertitel', () => {
		const entry = ( date, attributes = {} ) =>
			block(
				'timeline',
				attributes,
				`<div class="stk-block-timeline"><div class="stk-block-timeline__date">${ date }</div><div class="stk-block-timeline__content">${ column(
					{ columnSpacing: { top: 0, right: 0, bottom: 0, left: 0 } },
					text( {}, `Zu ${ date }` )
				) }</div></div>`
			);
		const { blocks, notes } = convert(
			entry( '2024', { timelinePosition: 'left' } ) +
				entry( '2025', { timelineIsLast: true } )
		);
		expect( notes ).toEqual( [] );
		expect( blocks ).toHaveLength( 1 );
		expect( blocks[ 0 ].attributes ).toMatchObject( {
			layout: 'alternate',
			lineWidth: '3px',
			markerSize: '11px',
		} );
		expect(
			blocks[ 0 ].innerBlocks.map( ( item ) =>
				item.innerBlocks.map( ( { attributes } ) => attributes.content )
			)
		).toEqual( [
			[ '2024', 'Zu 2024' ],
			[ '2025', 'Zu 2025' ],
		] );
	} );

	it( 'Hinweis: Farbe nach Typ, eigene Farbe geht vor', () => {
		const note = ( attributes ) =>
			convert(
				block(
					'notification',
					attributes,
					`<div class="stk-block-notification"><div class="stk-container">${ text() }</div></div>`
				)
			);
		const { first, notes } = note( { notificationType: 'error' } );
		expect( notes ).toEqual( [] );
		expect( first.name ).toBe( 'cf65/notification' );
		expect( first.attributes ).toMatchObject( {
			type: 'error',
			showIcon: false,
			dismissible: true,
			styleBackgroundColor: '#d9534f',
			styleBorderWidth: '0',
		} );
		expect(
			note( {
				isDismissible: false,
				containerBackgroundColor: '#123456',
			} ).first.attributes
		).toMatchObject( {
			dismissible: false,
			styleBackgroundColor: '#123456',
		} );
	} );

	it( 'Trennlinie', () => {
		const divider = ( attributes ) =>
			convert(
				block(
					'divider',
					attributes,
					'<div class="stk-block-divider"><hr/></div>'
				)
			);
		expect(
			divider( { height: 3, width: 80, color: '#ff0000' } ).first
				.attributes
		).toMatchObject( {
			thickness: '3px',
			width: { desktop: '80%' },
			color: '#ff0000',
			align: { desktop: 'auto' },
		} );
		const dots = divider( { className: 'is-style-dots' } );
		expect( dots.first.attributes ).toMatchObject( {
			design: 'dots',
			thickness: '8px',
			width: { desktop: '10%' },
		} );
		expect( dots.notes ).toHaveLength( 0 );
	} );

	it( 'Fortschritt: Verlauf und Schrift', () => {
		const { first, notes } = convert(
			block(
				'progress-bar',
				{
					progressColorType: 'gradient',
					progressColor1: '#ff0000',
					progressColor2: '#0000ff',
					progressColorGradientDirection: 45,
					fontSize: 20,
					textTransform: 'uppercase',
				},
				'<div><span class="stk-progress-bar__text">PHP</span></div>'
			)
		);
		expect( first.attributes ).toMatchObject( {
			fillColor: '#ff0000',
			fillColor2: '#0000ff',
			fillAngle: '45deg',
			labelSize: { desktop: '20px' },
			valueSize: { desktop: '20px' },
			labelTransform: 'uppercase',
		} );
		expect( notes ).toHaveLength( 0 );
	} );

	it( 'Fortschritt: Balken und Kreis, dynamischer Wert bleibt', () => {
		const progress = ( name, attributes ) =>
			convert(
				block(
					name,
					attributes,
					'<div><span class="stk-progress-bar__text">PHP</span></div>'
				)
			);
		expect(
			progress( 'progress-bar', { progressValue: '30', progressMax: 60 } )
				.first
		).toMatchObject( {
			name: 'cf65/progress-bar',
			attributes: {
				value: 50,
				label: 'PHP',
				barHeight: { desktop: '32px' },
			},
		} );
		expect(
			progress( 'progress-circle', { progressSize: 200 } ).first
		).toMatchObject( {
			name: 'cf65/progress-circle',
			attributes: { size: { desktop: '200px' }, linecap: 'butt' },
		} );
		expect(
			progress( 'progress-bar', { progressValue: '!#stk_dynamic/x!#' } )
				.notes
		).toContainEqual( {
			block: 'stackable/progress-bar',
			type: 'unsupported',
		} );
	} );

	it( 'Zitat: Icon und Text nebeneinander, Abstand aussen nur einmal', () => {
		const { first, notes } = convert(
			block(
				'blockquote',
				{ hasContainer: true, blockMargin: { top: 10 } },
				`<blockquote class="stk-block-blockquote"><div class="stk-container">${ icon }${ text() }</div></blockquote>`
			)
		);
		expect( notes ).toEqual( [] );
		expect( first.name ).toBe( 'cf65/columns' );
		expect( first.attributes.styleMarginTop ).toEqual( {
			desktop: '10px',
		} );
		expect( first.attributes ).toMatchObject( {
			gap: { desktop: '16px' },
			wrap: { desktop: 'nowrap' },
			styleBackgroundColor: '#ffffff',
		} );
		const [ left, right ] = first.innerBlocks;
		expect( left.attributes.width ).toEqual( {
			desktop: '36px',
			mobile: '36px',
		} );
		expect( left.innerBlocks[ 0 ].name ).toBe( 'cf65/icon' );
		expect( right.innerBlocks[ 0 ].name ).toBe( 'cf65/text' );

		expect(
			convert(
				block(
					'blockquote',
					{},
					`<blockquote class="stk-block-blockquote">${ text() }</blockquote>`
				)
			).first.name
		).toBe( 'cf65/card' );
	} );

	it( 'Inhaltsverzeichnis: Ebenen, Titel und Hinweis bei Ausnahmen', () => {
		const contents = ( attributes ) =>
			convert(
				block(
					'table-of-contents',
					attributes,
					'<nav><p class="stk-table-of-contents__title">Übersicht</p></nav>'
				)
			);
		const { first, notes } = contents( {
			includeH5: false,
			includeH6: false,
			headings: [ { content: 'A' } ],
			titleFontSize: 30,
			fontSize: 14,
			textColor1: '#123456',
		} );
		expect( notes ).toEqual( [] );
		expect( first ).toMatchObject( {
			name: 'cf65/table-of-contents',
			attributes: {
				title: 'Übersicht',
				minLevel: 2,
				maxLevel: 4,
				titleSize: { desktop: '30px' },
				linkSize: { desktop: '14px' },
				linkColor: '#123456',
			},
		} );
		expect(
			contents( {
				includeH3: false,
				headings: [ { content: 'A', isExcluded: true } ],
			} ).notes
		).toHaveLength( 2 );
	} );

	it( 'Countdown: festes Datum, wiederkehrend bleibt', () => {
		const countdown = ( type, attributes = {} ) =>
			convert(
				block(
					'countdown',
					attributes,
					`<div class="stk-block-countdown" data-stk-countdown-date="2027-06-01T09:30" data-stk-countdown-type="${ type }" data-stk-countdown-action="showMessage"><p class="stk-block-countdown__label">Days</p><p class="stk-block-countdown__message">Vorbei</p></div>`
				)
			);
		const { first, notes } = countdown( 'dueDate', {
			secondShow: false,
			digitFontSize: 50,
			digitFontWeight: '500',
			digitTextColor1: '#ff0000',
			labelTextTransform: 'uppercase',
		} );
		expect( notes ).toEqual( [] );
		expect( first ).toMatchObject( {
			name: 'cf65/countdown',
			attributes: {
				date: '2027-06-01T09:30',
				showDays: true,
				showSeconds: false,
				expiry: 'text',
				expiredText: 'Vorbei',
				numberSize: { desktop: '50px' },
				numberWeight: '500',
				numberColor: '#ff0000',
				labelTransform: 'uppercase',
				boxBackground: 'transparent',
			},
		} );
		expect( countdown( 'recurring' ).notes ).toContainEqual( {
			block: 'stackable/countdown',
			type: 'unsupported',
		} );
	} );

	it( 'Karte: nur mit Koordinaten', () => {
		const map = ( attributes ) =>
			convert(
				block(
					'map',
					attributes,
					'<div class="stk-block-map"><div class="stk-block-map__canvas"></div></div>'
				)
			);
		const { first, notes } = map( {
			usesApiKey: true,
			location: { lat: 47.05, lng: 8.31 },
			address: 'Luzern',
			zoom: 14,
			height: 400,
		} );
		expect( notes ).toEqual( [] );
		expect( first ).toMatchObject( {
			name: 'cf65/map',
			attributes: {
				lat: 47.05,
				lng: 8.31,
				zoom: 14,
				address: 'Luzern',
				height: { desktop: '400px' },
			},
		} );
		expect( map( { address: 'Luzern' } ).notes ).toContainEqual( {
			block: 'stackable/map',
			type: 'unsupported',
		} );
	} );

	it( 'Expand: Kurztext verschwindet nach dem Aufklappen', () => {
		const part = ( role, attributes, content ) =>
			text(
				{
					className: `stk-block-expand__${ role }`,
					customAttributes: [ [ 'aria-hidden', 'false' ] ],
					...attributes,
				},
				content
			);
		const button = ( role, attributes, label ) =>
			block(
				'button',
				{
					className: `is-style-link stk-block-expand__${ role }`,
					customAttributes: [ [ 'role', 'button' ] ],
					...attributes,
				},
				`<div class="stk-block"><a class="stk-link stk-button" href="#"><span class="stk-button__inner-text">${ label }</span></a></div>`
			);
		const expand = ( className ) =>
			convert(
				block(
					'expand',
					{ contentAlign: 'center' },
					`<div class="stk-block-expand"><div>${ [
						part( 'short-text', {}, 'Kurz' ),
						button(
							'show-button',
							{
								textColor1: '#ff0000',
								fontSize: 20,
								...( className && { className } ),
							},
							'Mehr'
						),
						part( 'more-text', { textColor1: '#00ff00' }, 'Lang' ),
						button( 'hide-button', {}, 'Weniger' ),
					].join( '' ) }</div></div>`
				)
			);
		const { first, notes } = expand();
		expect( notes ).toEqual( [] );
		expect( first ).toMatchObject( {
			name: 'cf65/expand',
			attributes: {
				teaser: true,
				moreLabel: 'Mehr',
				lessLabel: 'Weniger',
				buttonAlign: 'center',
				buttonColor: '#ff0000',
				buttonSize: { desktop: '20px' },
			},
			innerBlocks: [
				{ name: 'cf65/text', attributes: { content: 'Kurz' } },
				{
					name: 'cf65/text',
					attributes: {
						textColor: '#00ff00',
						textAlign: { desktop: 'center' },
					},
				},
			],
		} );
		expect( first.innerBlocks ).toHaveLength( 2 );
		expect( expand( 'stk-block-expand__show-button' ).notes ).toEqual( [
			{
				block: 'stackable/button',
				type: 'attribute',
				value: 'buttonBackgroundColor',
			},
		] );
		expect(
			convert( block( 'expand', {}, `<div>${ text() }</div>` ) ).notes
		).toEqual( [ { block: 'stackable/expand', type: 'unsupported' } ] );
	} );

	it( 'Image Box: Bild als Hintergrund, Inhalt erst bei Hover', () => {
		const title = block(
			'heading',
			{ textColor1: '#FFFFFF' },
			'<div class="stk-block"><h4 class="stk-block-heading__text">Titel</h4></div>'
		);
		const { first, notes } = convert(
			block(
				'image-box',
				{ className: 'is-style-default' },
				`<div class="stk-block-image-box"><div>${ [
					block(
						'image',
						{
							imageId: 7,
							imageUrl: 'https://example.org/a.jpg',
							imageHeight: 350,
							imageOverlayColorParentHover: '#000000B3',
						},
						'<div class="stk-block"><img src="https://example.org/a.jpg"/></div>'
					),
					column(
						{ templateLock: false, blockVerticalAlign: 'center' },
						title +
							text( {
								opacity: 0,
								opacityParentHover: 1,
								transform: 'translateY(-24px)',
								transformParentHover: 'translateY(0px)',
							} )
					),
				].join(
					''
				) }</div><a class="stk-block-link" href="/ziel"></a></div>`
			)
		);
		expect( notes ).toEqual( [] );
		expect( first ).toMatchObject( {
			name: 'cf65/image-box',
			attributes: {
				styleBackgroundImage: {
					url: 'https://example.org/a.jpg',
					id: 7,
				},
				minHeight: { desktop: '350px' },
				verticalAlign: { desktop: 'center' },
				textAlign: { desktop: 'center' },
				overlayColor: '#000000B3',
				overlayOpacity: '0',
				overlayOpacityHover: '0.3',
				revealContent: '0',
				revealShift: '-24px',
				linkUrl: '/ziel',
				linkLabel: 'Titel',
			},
			innerBlocks: [ { name: 'cf65/heading' }, { name: 'cf65/text' } ],
		} );
		expect( first.attributes.revealTitle ).toBeUndefined();
		expect( first.innerBlocks[ 1 ].attributes ).not.toHaveProperty(
			'styleOpacity'
		);
		expect(
			convert( block( 'image-box', {}, `<div>${ text() }</div>` ) ).notes
		).toEqual( [ { block: 'stackable/image-box', type: 'unsupported' } ] );
	} );

	it( 'Number Box: Zahl im Kreis', () => {
		const number = ( attributes ) =>
			convert(
				block(
					'number-box',
					attributes,
					'<div class="stk-block-number-box"><div><span class="stk-block-number-box__text">3</span></div></div>'
				)
			);
		const { first, notes } = number( {
			contentAlign: 'center',
			shapeBackgroundColor: '#ff0000',
			shapeSize: 120,
			shapeBorderType: 'dashed',
			shapeBorderColor: '#00ff00',
			fontSize: 40,
		} );
		expect( notes ).toEqual( [] );
		expect( first ).toMatchObject( {
			name: 'cf65/number-box',
			attributes: {
				number: '3',
				numberSize: { desktop: '40px' },
				numberColor: '#ffffff',
				shapeSize: { desktop: '120px' },
				shapeColor: '#ff0000',
				shapeRadius: '50%',
				shapeAlign: { desktop: 'center' },
				shapeBorderStyle: 'dashed',
				shapeBorderWidth: { desktop: '1px' },
				shapeBorderColor: '#00ff00',
			},
		} );
		const plain = number( { hasShape: false } ).first.attributes;
		expect( plain.shapeSize ).toBeUndefined();
		expect( plain.numberColor ).toBeUndefined();
	} );

	it( 'Separator: ähnlichste Form, gespiegelt, volle Breite', () => {
		const separator = ( attributes ) =>
			convert(
				block(
					'separator',
					attributes,
					'<div class="stk-block-separator"><div class="stk-block-separator__inner"></div></div>'
				)
			);
		const { first, notes } = separator( {
			separatorDesign: 'slant-1',
			separatorInverted: true,
			separatorFlipVertically: true,
			separatorHeight: 120,
			separatorWidth: 1.5,
			separatorColor: '#ff0000',
		} );
		expect( notes ).toEqual( [] );
		expect( first ).toMatchObject( {
			name: 'cf65/separator',
			attributes: {
				align: 'full',
				design: 'slant',
				flipX: true,
				flipY: true,
				height: { desktop: '120px' },
				shapeWidth: { desktop: '150%' },
				color: '#ff0000',
			},
		} );
		expect(
			separator( {
				separatorLayer2Show: true,
				separatorLayer2Color: '#f00',
			} ).notes.map( ( { value } ) => value )
		).toEqual( [ 'separatorDesign', 'separatorLayer2' ] );
	} );

	it( 'Hover der übergeordneten Box', () => {
		const { inner, notes } = ( () => {
			const result = convert(
				columns(
					{},
					column(
						{},
						text( {
							textColor1: '#111111',
							textColor1ParentHover: '#ffffff',
							opacity: 0.5,
							opacityParentHover: 1,
							transform: 'translateY(32px) scale(0.9)',
							transformParentHover: 'translateY(0px)',
						} ) +
							text( {
								positionNum: { top: 10 },
								positionNumHover: { top: -5 },
							} ) +
							// Gleicher Wert wie normal: wirkungslos.
							text( {
								textColor1: '#111111',
								textColor1Hover: '#222222',
								textColor1ParentHover: '#111111',
							} ) +
							// Eigener Hover-Wert neben dem der Box.
							text( {
								textColor1Hover: '#222222',
								textColor1ParentHover: '#333333',
							} )
					)
				)
			);
			return {
				inner: result.first.innerBlocks[ 0 ].innerBlocks.map(
					( { attributes } ) => attributes
				),
				notes: result.notes,
			};
		} )();
		expect( inner[ 0 ] ).toMatchObject( {
			styleHoverParent: true,
			textColor: '#111111',
			textColorHover: '#ffffff',
			styleOpacity: '0.5',
			styleOpacityHover: '1',
			styleTranslateY: { desktop: '32px' },
			styleScale: { desktop: '0.9' },
			styleTranslateYHover: '0px',
		} );
		expect( inner[ 1 ].styleTranslateYHover ).toBe( '-15px' );
		expect( inner[ 1 ].styleHoverParent ).toBeUndefined();
		expect( inner[ 2 ].styleHoverParent ).toBeUndefined();
		expect( inner[ 2 ].textColorHover ).toBe( '#222222' );
		expect( inner[ 3 ].textColorHover ).toBe( '#333333' );
		expect( notes ).toEqual( [
			{
				block: 'stackable/text',
				type: 'attribute',
				value: 'textColor1Hover',
			},
		] );
	} );

	it( 'Angaben älterer Versionen: Verlauf, Icon-Liste, Farbklasse', () => {
		const gradient = ( attributes ) =>
			convert(
				columns(
					{
						hasBackground: true,
						blockBackgroundColorType: 'gradient',
						blockBackgroundColor: '#ffffff',
						blockBackgroundColor2: '#000000',
						...attributes,
					},
					column( {}, text() )
				)
			);
		expect( gradient( {} ).first.attributes ).toMatchObject( {
			styleBackgroundColor: '#ffffff',
			styleBackgroundColor2: '#000000',
			styleBackgroundAngle: '90deg',
		} );
		const split = gradient( {
			blockBackgroundGradientDirection: 180,
			blockBackgroundGradientLocation1: 50,
			blockBackgroundGradientLocation2: 50,
		} );
		expect( split.notes ).toEqual( [] );
		expect( split.first.attributes.customCss ).toContain(
			'linear-gradient(180deg, #ffffff 50%, #000000 50%)'
		);

		const { first, notes } = convert(
			block(
				'icon-list',
				{ iconSize: 1.5, iconVerticalAlignment: 'baseline' },
				'<div class="stk-block"><ul><li>Eins</li><li><strong>Zwei</strong></li></ul></div>'
			)
		);
		expect( notes ).toEqual( [] );
		expect( first.attributes ).toMatchObject( {
			iconSize: { desktop: '1.5em' },
			alignItems: { desktop: 'baseline' },
		} );
		expect(
			first.innerBlocks.map( ( { attributes } ) => attributes.content )
		).toEqual( [ 'Eins', '<strong>Zwei</strong>' ] );

		expect(
			convert( text( { textColorClass: 'has-palette-color-8-color' } ) )
				.first.attributes.textColor
		).toBe( 'var(--theme-palette-color-8)' );
	} );

	it( 'Spalte ohne Container: Abstand, Breite und Lage gelten', () => {
		const { first, notes } = convert(
			columns(
				{},
				column(
					{
						containerPadding: { top: 40 },
						containerWidth: 600,
						containerHorizontalAlign: 'center',
						containerVerticalAlign: 'flex-end',
						containerBorderColor: '#ff0000',
					},
					text()
				)
			)
		);
		expect( notes ).toEqual( [] );
		expect( first.innerBlocks[ 0 ].attributes ).toMatchObject( {
			paddingTop: { desktop: '40px' },
			contentWidth: { desktop: '600px' },
			contentPosition: 'auto',
			justifyContent: { desktop: 'flex-end' },
		} );
	} );

	it( 'Posts: Abfrage, Teile und Gestaltung', () => {
		const posts = ( attributes, inner = '' ) =>
			convert(
				block(
					'posts',
					attributes,
					`<div class="stk-block-posts"><div>!#title!#</div>${ inner }</div>`
				)
			);
		const plain = posts( {} );
		expect( plain.notes ).toEqual( [] );
		expect( plain.first ).toMatchObject( {
			name: 'cf65/posts',
			attributes: {
				layout: 'card',
				perPage: 6,
				excludeCurrent: false,
				elements: [
					'terms',
					'image',
					'title',
					'author',
					'date',
					'comments',
					'excerpt',
					'button',
				],
				columns: { desktop: '2' },
				excerptLength: 55,
			},
		} );
		const { first, notes } = posts( {
			className: 'is-style-list',
			type: 'page',
			numberOfItems: 4,
			orderBy: 'title',
			order: 'asc',
			taxonomyType: 'topic',
			taxonomy: '3,5',
			postExclude: '9',
			contentOrder: [ 'title', 'meta', 'excerpt' ],
			commentsShow: false,
			authorShow: false,
			imageWidth: 35,
			imageWidthUnit: '%',
			imageHeight: 200,
			hasContainer: true,
			containerBackgroundColor: '#eeeeee',
			titleTextTag: 'h4',
			titleFontSize: 22,
			titleTextColor1: '#ff0000',
			readmoreText: 'Mehr',
		} );
		expect( notes ).toEqual( [] );
		expect( first.attributes ).toMatchObject( {
			layout: 'list',
			postType: 'page',
			perPage: 4,
			orderBy: 'title',
			order: 'asc',
			taxQuery: { topic: [ 3, 5 ] },
			exclude: [ 9 ],
			elements: [ 'image', 'title', 'date', 'excerpt' ],
			imageHeight: { desktop: '200px' },
			itemBackground: '#eeeeee',
			itemPadding: { desktop: '32px', mobile: '24px' },
			titleLevel: 4,
			titleSize: { desktop: '22px' },
			titleColor: '#ff0000',
			buttonText: 'Mehr',
		} );
		const other = posts(
			{ taxonomy: '3', taxonomyFilterType: '__not_in' },
			block( 'pagination', {}, '<div></div>' )
		);
		expect( other.first.attributes.pagination ).toBe( 'numbers' );
		expect( other.notes.map( ( { value } ) => value ) ).toEqual( [
			'taxonomyFilterType',
		] );
	} );
} );

describe( 'Treue zum Original', () => {
	const SVG = ( fill ) =>
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><path d="M0 0h9v9z" ${ fill }/></svg>`;
	const button = ( attributes ) =>
		block(
			'button',
			attributes,
			'<div class="stk-block"><a class="stk-button" href="/a/"><span class="stk-button__inner-text">Los</span></a></div>'
		);
	const group = ( attributes, ...inner ) =>
		block( 'button-group', attributes, `<div>${ inner.join( '' ) }</div>` );

	it( 'Abstandhalter ohne Rand, Linie mit Rand und Innenabstand', () => {
		const { first } = convert( block( 'spacer', { height: 80 } ) );
		expect( first.attributes.styleMarginBottom ).toEqual( {
			desktop: '0',
		} );
		const divider = block( 'divider', {
			blockPadding: { top: 80, bottom: 10 },
			blockMargin: { bottom: 0 },
		} );
		const { blocks } = convert(
			[ divider, columns( {}, column( {}, divider ) ) ].join( '' )
		);
		const margins = ( { attributes } ) => [
			attributes.styleMarginTop?.desktop,
			attributes.styleMarginBottom?.desktop,
		];
		// Oben fällt der Rand der Linie mit dem des Nachbarn zusammen.
		expect( margins( blocks[ 0 ] ) ).toEqual( [ '80px', '10px' ] );
		expect(
			margins( blocks[ 1 ].innerBlocks[ 0 ].innerBlocks[ 0 ] )
		).toEqual( [ '88px', '18px' ] );
	} );

	it( 'Verlauf mit Lagen liegt über dem Bild', () => {
		const { first, notes } = convert(
			columns(
				{
					hasBackground: true,
					blockBackgroundColorType: 'gradient',
					blockBackgroundColor: '#111111',
					blockBackgroundColor2: 'transparent',
					blockBackgroundGradientDirection: 0,
					blockBackgroundGradientLocation1: 30,
					blockBackgroundMediaUrl: 'https://example.org/bild.jpg',
					blockBackgroundTintStrength: 10,
				},
				column( {}, text() )
			)
		);
		expect( notes ).toEqual( [] );
		expect( first.attributes ).toMatchObject( {
			styleOverlayColor: '#111111',
			styleOverlayColor2: 'transparent',
			styleOverlayOpacity: '1',
		} );
		expect( first.attributes.customCss ).toContain(
			'linear-gradient(0deg, #111111 30%, transparent 100%)'
		);
	} );

	it( 'Icon: Farbe aus dem SVG und Schatten der Form', () => {
		const icon = ( attributes ) =>
			convert(
				block(
					'icon',
					attributes,
					'<div class="stk-block"><span class="stk--svg-wrapper"></span></div>'
				)
			).first.attributes;
		expect( icon( { icon: SVG( 'style="fill:#ec6a2b"' ) } ).color ).toBe(
			'#ec6a2b'
		);
		expect( icon( { icon: SVG( 'fill="currentColor"' ) } ).color ).toBe(
			'#a6a6a6'
		);
		expect(
			icon( { icon: SVG( 'fill="#fff"' ), iconColor1: '#123456' } ).color
		).toBe( '#123456' );
		expect(
			icon( {
				icon: SVG( '' ),
				shapeColor1: '#eeeeee',
				blockShadow: '7px 7px 0px 0px #000000',
			} ).shapeShadow
		).toBe( '7px 7px 0px 0px #000000' );
	} );

	it( 'Button: Rahmen zählt zum Innenabstand, volle Breite in der Gruppe', () => {
		const { attributes } = convert(
			button( {
				buttonPadding: { left: 45, right: 45 },
				buttonBorderType: 'solid',
				buttonBorderWidth: { top: 2, right: 2, bottom: 2, left: 2 },
			} )
		).first;
		expect( attributes ).toMatchObject( {
			paddingBlock: { desktop: '10px' },
			paddingInline: { desktop: '43px' },
			borderWidth: { desktop: '2px' },
		} );
		const wide = convert( group( {}, button( { buttonFullWidth: true } ) ) )
			.first.innerBlocks[ 0 ].attributes;
		expect( wide.width ).toEqual( { desktop: '100%' } );
		expect( wide.customCss ).toContain( 'flex-basis: 100%' );
	} );

	it( 'Blocksy gibt Buttons eigene Vorgaben', () => {
		const markup = group( {}, button( {} ) );
		const plain = convert( markup ).first;
		const themed = convert( markup, 'blocksy' ).first;
		expect( plain.attributes.gap ).toEqual( { desktop: '12px' } );
		expect( plain.innerBlocks[ 0 ].attributes.borderRadius ).toBe( '0' );
		expect( themed.attributes.gap ).toEqual( { desktop: '24px' } );
		expect( themed.innerBlocks[ 0 ].attributes ).toMatchObject( {
			borderRadius: '3px',
			fontSize: { desktop: '15px' },
		} );
	} );

	it( 'Untertitel bleibt in gewöhnlicher Schrift', () => {
		const { attributes } = convert(
			block(
				'subtitle',
				{},
				'<div class="stk-block"><p class="stk-block-subtitle__text">Neu</p></div>'
			)
		).first;
		expect( attributes ).toMatchObject( {
			textTransform: 'none',
			letterSpacing: '0',
		} );
	} );

	it( 'Zeilen haben ohne Angabe keinen Abstand', () => {
		const NONE = { top: 0, right: 0, bottom: 0, left: 0 };
		const plain = column( { columnSpacing: NONE }, text() );
		const { attributes } = convert(
			columns( { columnGap: 60 }, plain, plain )
		).first;
		expect( attributes ).toMatchObject( {
			gap: { desktop: '60px' },
			rowGap: { desktop: '0' },
		} );
	} );

	it( 'Rahmen um das Bild umgibt die Bild-Box', () => {
		const { attributes } = convert(
			block(
				'image-box',
				{},
				`<div>${ block(
					'image',
					{
						imageUrl: 'https://example.org/bild.jpg',
						imageHeight: 600,
						blockBorderType: 'solid',
						blockBorderColor: '#ffffff',
						blockBorderWidth: {
							top: 7,
							right: 7,
							bottom: 7,
							left: 7,
						},
					},
					'<div class="stk-block"><figure><img src="https://example.org/bild.jpg"/></figure></div>'
				) }${ column(
					{
						containerPadding: {
							top: 40,
							right: 40,
							bottom: 40,
							left: 40,
						},
					},
					text()
				) }</div>`
			)
		).first;
		expect( attributes ).toMatchObject( {
			styleBorderStyle: 'solid',
			styleBorderWidth: '7px',
			minHeight: { desktop: '614px' },
			stylePaddingBlock: { desktop: '33px' },
		} );
	} );

	it( 'Button im Stil „Link“ ist nur Text', () => {
		const markup = button( { className: 'is-style-link' } );
		expect( convert( markup ).first.attributes ).toMatchObject( {
			backgroundColor: 'transparent',
			textColor: 'currentcolor',
			paddingBlock: { desktop: '0' },
			paddingInline: { desktop: '0' },
		} );
		expect( convert( markup, 'blocksy' ).first.attributes.textColor ).toBe(
			'var(--theme-link-initial-color)'
		);
	} );

	it( 'Linie über und unter der Überschrift wird zur Trennlinie', () => {
		const heading = block(
			'heading',
			{
				showTopLine: true,
				topLineColor: '#a0876e',
				topLineMargin: 20,
				topLineAlign: 'center',
				showBottomLine: true,
				blockMargin: { top: 5, bottom: 30 },
			},
			'<div class="stk-block"><h2 class="stk-block-heading__text">Titel</h2></div>'
		);
		const { blocks, notes, count } = convert( heading );
		expect( notes ).toEqual( [] );
		expect( count ).toBe( 1 );
		expect( blocks.map( ( { name } ) => name ) ).toEqual( [
			'cf65/divider',
			'cf65/heading',
			'cf65/divider',
		] );
		expect( blocks[ 0 ].attributes ).toMatchObject( {
			thickness: '4px',
			color: '#a0876e',
			width: { desktop: '100px' },
			align: { desktop: 'auto' },
			styleMarginTop: { desktop: '5px' },
			styleMarginBottom: { desktop: '20px' },
		} );
		expect( blocks[ 1 ].attributes ).toMatchObject( {
			styleMarginTop: { desktop: '0' },
			styleMarginBottom: { desktop: '0' },
		} );
		expect( blocks[ 2 ].attributes ).toMatchObject( {
			styleMarginTop: { desktop: '0' },
			styleMarginBottom: { desktop: '30px' },
		} );
	} );

	it( 'Icon mit Text behält in Blocksy die Schrift der Überschrift', () => {
		const label = block(
			'icon-label',
			{},
			`<div>${ block(
				'icon',
				{ icon: SVG( '' ) },
				'<div class="stk-block"></div>'
			) }${ block(
				'heading',
				{ textTag: 'h4', fontSizeTablet: 20 },
				'<div class="stk-block"><h4 class="stk-block-heading__text">A</h4></div>'
			) }</div>`
		);
		expect( convert( label, 'blocksy' ).first.attributes ).toMatchObject( {
			fontSize: { desktop: '25px', tablet: '20px' },
			fontWeight: '700',
		} );
		expect( convert( label ).first.attributes.fontWeight ).toBeUndefined();
	} );

	it( 'Schrift über 50px ist auf Tablet und Handy begrenzt', () => {
		const size = ( attributes ) =>
			convert( text( attributes ) ).first.attributes.fontSize;
		expect( size( { fontSize: 80 } ) ).toEqual( {
			desktop: '80px',
			tablet: '50px',
		} );
		expect( size( { fontSize: 80, fontSizeTablet: 60 } ) ).toEqual( {
			desktop: '80px',
			tablet: '60px',
		} );
		expect( size( { fontSize: 50 } ) ).toEqual( { desktop: '50px' } );
	} );

	it( 'Text der Icon-Box ist unter dem Titel eingerückt', () => {
		const box = ( className ) =>
			convert(
				block(
					'icon-box',
					{},
					`<div><div class="${ className }">${ text() }</div></div>`
				)
			).first.innerBlocks[ 0 ].attributes.stylePaddingLeft;
		expect( box( 'stk-block-icon-box__content' ) ).toEqual( {
			desktop: '64px',
		} );
		expect( box( 'stk-block-content' ) ).toBeUndefined();
	} );

	it( 'Bild-Box ohne Höhe zeigt das ganze Bild', () => {
		const { attributes } = convert(
			block(
				'image-box',
				{},
				`<div>${ block(
					'image',
					{
						imageUrl: 'https://example.org/bild.jpg',
						imageWidthAttribute: 900,
						imageHeightAttribute: 600,
					},
					'<div class="stk-block"><figure><img src="https://example.org/bild.jpg"/></figure></div>'
				) }${ column( {}, text() ) }</div>`
			)
		).first;
		expect( attributes.minHeight ).toEqual( { desktop: '0' } );
		expect( attributes.customCss ).toContain( 'aspect-ratio: 900 / 600' );
	} );

	it( 'Spalten bleiben trotz verschiedener Innenabstände gleich breit', () => {
		const padded = { blockPadding: { left: 30, right: 30 } };
		const { first } = convert(
			columns( {}, column( {}, text() ), column( padded, text() ) )
		);
		expect( first.attributes.gapMode ).toBe( 'include' );
		expect(
			first.innerBlocks.map( ( { attributes } ) => attributes.width )
		).toEqual( [ { desktop: '50%' }, { desktop: '50%' } ] );
		const same = convert(
			columns( {}, column( padded, text() ), column( padded, text() ) )
		).first;
		expect( same.attributes.gapMode ).toBeUndefined();
		expect( same.innerBlocks[ 0 ].attributes.width ).toBeUndefined();
	} );

	it( 'Ältere Icon-Liste: Abstand auch nach dem letzten Eintrag', () => {
		const list = ( style ) =>
			convert(
				block(
					'icon-list',
					{ rowGap: 16, blockMargin: { bottom: 20 } },
					`<div class="stk-block">${ style }${ block(
						'icon-list-item',
						{},
						'<li><span class="stk-block-icon-list-item__text">A</span></li>'
					) }</div>`
				)
			).first.attributes.styleMarginBottom;
		expect( list( '' ) ).toEqual( { desktop: '20px' } );
		expect(
			list( '<style>.stk-1 li{margin-bottom:16px !important}</style>' )
		).toEqual( { desktop: '36px' } );
	} );
} );

describe( 'Greenshift', () => {
	const gs = ( name, attributes, html = '' ) =>
		`<!-- wp:greenshift-blocks/${ name } ${ JSON.stringify(
			attributes
		) } -->${ html }<!-- /wp:greenshift-blocks/${ name } -->`;
	const heading = ( attributes = {}, content = 'Titel' ) =>
		gs(
			'heading',
			attributes,
			`<h2 class="gspb_heading">${ content }</h2>`
		);
	const col = ( attributes, ...inner ) =>
		gs( 'row-column', attributes, `<div>${ inner.join( '' ) }</div>` );
	const row = ( attributes, ...inner ) =>
		gs(
			'row',
			attributes,
			`<div><div class="gspb_row__content">${ inner.join( '' ) }</div></div>`
		);
	const SVG =
		'<svg viewBox="0 0 24 24" width="15" height="15"><path d="M1 1h8v8H1z"></path></svg>';

	it( 'wird erkannt und gezählt, auch neben Stackable', () => {
		const markup = heading() + text();
		expect( hasForeign( markup ) ).toBe( true );
		const { count, blocks } = convert( markup );
		expect( count ).toBe( 2 );
		expect( blocks.map( ( { name } ) => name ) ).toEqual( [
			'cf65/heading',
			'cf65/text',
		] );
	} );

	it( 'Zeile und Spalten mit Werten pro Gerät', () => {
		const { first, notes } = convert(
			row(
				{},
				col(
					{
						width: '6',
						spacing: {
							padding: {
								values: {
									top: [ '40px', null, null, '20px' ],
								},
							},
						},
					},
					heading( { typography: { size: [ '40px', '30px' ] } } )
				),
				col( { width: '6' }, heading() )
			)
		);
		expect( notes ).toEqual( [] );
		expect( first.name ).toBe( 'cf65/columns' );
		expect( first.innerBlocks ).toHaveLength( 2 );
		const [ one ] = first.innerBlocks;
		expect( one.attributes.paddingTop ).toEqual( {
			desktop: '40px',
			mobile: '20px',
		} );
		expect( one.innerBlocks[ 0 ].attributes ).toMatchObject( {
			content: 'Titel',
			fontSize: { desktop: '40px', tablet: '30px' },
		} );
	} );

	it( 'Button: Breite am Link, Icon in der Grösse des SVG', () => {
		const { first, icons } = convert(
			gs(
				'buttonbox',
				{
					buttonContent: 'Los',
					blockWidth: {
						widthType: 'custom',
						customWidth: { value: [ '100%' ] },
					},
					enableIcon: true,
					iconRight: true,
					iconBox_icon: { iconSize: [ null, '12px' ] },
				},
				`<div><a class="gspb-buttonbox" href="/ziel"><span class="gspb-buttonbox-title">Los</span><span class="gspb-buttonbox-icon">${ SVG }</span></a></div>`
			)
		);
		expect( first.name ).toBe( 'cf65/button' );
		expect( first.attributes ).toMatchObject( {
			content: 'Los',
			url: '/ziel',
			width: { desktop: '100%' },
			iconPosition: 'row-reverse',
			iconSize: { desktop: '15px', tablet: '12px' },
		} );
		expect( first.attributes.customCss ?? '' ).not.toContain( 'width' );
		expect( Object.keys( icons )[ 0 ] ).toMatch( /^custom-greenshift-/ );
	} );

	it( 'Icon: Höhe 0 heisst nicht gesetzt', () => {
		const { first, notes } = convert(
			gs(
				'iconbox',
				{ iconBox_icon: { iconSize: [ '50px' ], iconSizeY: [ 0 ] } },
				`<div>${ SVG }</div>`
			)
		);
		expect( first.attributes.size ).toEqual( { desktop: '50px' } );
		expect( first.attributes.customCss ).toBeUndefined();
		expect( notes ).toEqual( [] );
	} );

	it( 'Icon: zu aufwendige Zeichnung wird zum Bild', () => {
		const { first } = convert(
			gs(
				'iconbox',
				{
					iconBox_icon: {
						icon: { image: { id: 7, url: '/bild.svg' } },
					},
				},
				`<div><svg viewBox="0 0 9 9"><path d="M${ '1 1'.repeat(
					7000
				) }"></path></svg></div>`
			)
		);
		expect( first.name ).toBe( 'cf65/image' );
		expect( first.attributes.url ).toBe( '/bild.svg' );
	} );

	const list = ( attributes ) =>
		gs(
			'iconlist',
			{
				iconsList: [ { content: 'A' }, { content: 'B' } ],
				...attributes,
			},
			`<div>${ [ 'A', 'B' ]
				.map(
					( item ) =>
						`<div class="gspb_iconsList__item">${ SVG }<span class="gspb_iconsList__item__text">${ item }</span></div>`
				)
				.join( '' ) }</div>`
		);
	const below = ( value ) => ( {
		margin: { values: { bottom: [ value ] } },
	} );

	it( 'Icon-Liste: Abstand unter dem letzten Eintrag', () => {
		const { first } = convert( list( { spacingList: below( '10px' ) } ) );
		expect(
			first.innerBlocks.map( ( b ) => b.attributes.content )
		).toEqual( [ 'A', 'B' ] );
		expect( first.attributes.gap ).toEqual( { desktop: '10px' } );
		expect( first.attributes.styleMarginBottom ).toEqual( {
			desktop: '10px',
		} );
		// Ränder fallen zusammen: Der grössere gilt.
		expect(
			convert(
				list( {
					spacingList: below( '10px' ),
					spacing: below( '30px' ),
				} )
			).first.attributes.styleMarginBottom
		).toEqual( { desktop: '30px' } );
	} );

	it( 'Fortschritt: Zeilenhöhe ist Schriftgrösse plus 8px', () => {
		const { first } = convert(
			gs( 'progressbar', {
				title: 'Web',
				progress: 65,
				fontsize: [ 16 ],
			} )
		);
		expect( first.attributes ).toMatchObject( {
			label: 'Web',
			value: 65,
			labelSize: { desktop: '16px' },
			labelLineHeight: { desktop: '1.5' },
		} );
	} );

	it( 'Accordion mit Einträgen', () => {
		const { first } = convert(
			gs(
				'accordion',
				{ togglefirst: true },
				`<div>${ gs(
					'accordionitem',
					{ title: 'Frage', open: true },
					`<div>${ heading( {}, 'Antwort' ) }</div>`
				) }</div>`
			)
		);
		expect( first.name ).toBe( 'cf65/accordion' );
		expect( first.innerBlocks[ 0 ].attributes ).toMatchObject( {
			title: 'Frage',
			open: true,
		} );
		expect( first.innerBlocks[ 0 ].innerBlocks[ 0 ].name ).toBe(
			'cf65/heading'
		);
	} );

	it( 'Zähler mit Beschriftung', () => {
		const { first } = convert(
			gs( 'counter', { end: 20, postfix: '+', label: 'Jahre' } )
		);
		const inner = first.innerBlocks[ 0 ].innerBlocks;
		expect( inner.map( ( { name } ) => name ) ).toEqual( [
			'cf65/count-up',
			'cf65/text',
		] );
		expect( inner[ 0 ].attributes.number ).toBe( '20+' );
	} );

	it( 'Unbekanntes bleibt und wird gemeldet', () => {
		const markup = gs( 'unbekannt', { id: 'gsbp-1' }, '<div>X</div>' );
		const { count, notes, nodes } = analyse( markup );
		expect( count ).toBe( 0 );
		expect( notes ).toHaveLength( 1 );
		expect( buildMarkup( nodes ) ).toBe( markup );
	} );
} );
