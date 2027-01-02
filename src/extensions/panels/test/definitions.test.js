import { describe, expect, it } from 'vitest';

import { generateCss } from '../../../styles/generator';
import { blockPanels, panelTabs, PANELS, withPanels } from '../definitions';

const METADATA = {
	name: 'cf65/test',
	attributes: {
		uniqueId: { type: 'string' },
		styleBorderRadius: { type: 'string', default: '4px' },
	},
	supports: {
		cf65: {
			panels: [ 'margin', 'border', 'backgroundImage', 'unbekannt' ],
			styles: [ { attr: 'textColor', property: 'color', type: 'color' } ],
		},
	},
};

describe( 'withPanels', () => {
	it( 'ergänzt Attribute, Styles und Bindungen wie Panels::apply()', () => {
		const result = withPanels( METADATA );

		expect( result.attributes ).toHaveProperty( 'styleMarginTop' );
		expect( result.attributes ).toHaveProperty( 'styleBackgroundImage' );
		expect( result.attributes ).not.toHaveProperty( 'styleShadow' );
		expect( result.attributes.styleBorderRadius.default ).toBe( '4px' );

		const attrs = result.supports.cf65.styles.map(
			( entry ) => entry.attr
		);
		expect( attrs[ 0 ] ).toBe( 'textColor' );
		expect( attrs ).toEqual(
			expect.arrayContaining( [
				'styleMarginBottom',
				'styleBorderColorHover',
				'styleBackgroundRepeat',
			] )
		);
		expect( result.supports.cf65.dynamic.styleBackgroundImage ).toEqual( {
			kind: 'image',
			style: 'background-image',
		} );
	} );

	it( 'lässt Blöcke ohne Panels unverändert', () => {
		const plain = { name: 'cf65/plain', supports: { cf65: {} } };
		expect( withPanels( plain ) ).toBe( plain );
	} );

	it( 'kennt Tabs und gültige Panels', () => {
		// Mit uniqueId: automatische Panels „width“, „transform“, „motion“, „position“, „hover“, „visibility“, „customCss“ und „blockStyle“.
		expect( blockPanels( METADATA ) ).toEqual( [
			'margin',
			'border',
			'backgroundImage',
			'width',
			'transform',
			'motion',
			'position',
			'hover',
			'visibility',
			'customCss',
			'blockStyle',
		] );
		expect( panelTabs( METADATA ) ).toEqual( {
			layout: true,
			style: true,
		} );
		expect( Object.keys( PANELS ) ).not.toContain( '$comment' );
	} );

	it( 'automatische Panels wie Panels::apply() (AdvancedTest)', () => {
		const result = withPanels( {
			name: 'cf65/test',
			attributes: { uniqueId: { type: 'string' } },
			supports: { cf65: { panels: [ 'motion', 'margin' ] } },
		} );
		expect( result.supports.cf65.panels ).toEqual( [
			'motion',
			'margin',
			'width',
			'transform',
			'position',
			'hover',
			'visibility',
			'customCss',
			'blockStyle',
		] );
		expect( result.supports.cf65.capabilities ).toEqual( {
			customCss: 'unfiltered_html',
		} );
		expect( result.attributes ).toHaveProperty( 'cf65Motion' );
		expect( result.attributes ).toHaveProperty( 'styleScaleHover' );

		const plain = {
			name: 'cf65/plain',
			attributes: { text: { type: 'string' } },
		};
		expect( withPanels( plain ) ).toBe( plain );
		expect(
			blockPanels( {
				...plain,
				name: 'core/paragraph',
				attributes: { uniqueId: {} },
			} )
		).toEqual( [] );
	} );

	it( 'Transform-CSS wie der PHP-Test (AdvancedTest)', () => {
		const map = withPanels( {
			name: 'cf65/test',
			attributes: { uniqueId: { type: 'string' } },
		} ).supports.cf65.styles;
		expect(
			generateCss( 'abcd1234', map, {
				styleTranslateY: { desktop: '-10px', mobile: '0' },
				styleRotate: { desktop: '5deg' },
				styleScale: { tablet: '0.9' },
				styleTransformOrigin: 'top left',
				styleScaleHover: '1.05',
				styleSkewX: { desktop: '10px' },
			} )
		).toBe(
			'.cf65-abcd1234{--cf65-tf-y:-10px;--cf65-tf-rotate:5deg;transform-origin:top left}' +
				'.cf65-abcd1234:hover{--cf65-tf-scale:1.05}' +
				'@media (max-width:1024px){.cf65-abcd1234{--cf65-tf-scale:0.9}}' +
				'@media (max-width:767px){.cf65-abcd1234{--cf65-tf-y:0}}'
		);
	} );

	it( 'erzeugt dasselbe CSS wie der PHP-Test (PanelsTest)', () => {
		const map = withPanels( {
			...METADATA,
			supports: {
				cf65: {
					panels: [
						'margin',
						'padding',
						'border',
						'shadow',
						'backgroundColor',
						'backgroundImage',
					],
					styles: [],
				},
			},
		} ).supports.cf65.styles;

		expect(
			generateCss( 'abcd1234', map, {
				styleMarginTop: { desktop: '2rem', mobile: '1rem' },
				styleBorderWidth: '1px',
				styleBorderStyle: 'solid',
				styleBorderColorHover: '#ff0000',
				styleShadow: '0 4px 12px rgba(0,0,0,.15)',
				styleBackgroundImage: {
					url: '/wp-content/uploads/a.jpg',
					id: 3,
				},
				styleBackgroundPosition: 'center center',
			} )
		).toBe(
			'.cf65-abcd1234.cf65-abcd1234.cf65-abcd1234{margin-top:2rem}.cf65-abcd1234{border-width:1px;border-style:solid;box-shadow:0 4px 12px rgba(0,0,0,.15);background-image:url(/wp-content/uploads/a.jpg);background-position:center center}' +
				'.cf65-abcd1234:hover{border-color:#ff0000}' +
				'@media (max-width:767px){.cf65-abcd1234.cf65-abcd1234.cf65-abcd1234{margin-top:1rem}}'
		);
	} );
} );
