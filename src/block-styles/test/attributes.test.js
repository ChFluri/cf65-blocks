import { describe, expect, it } from 'vitest';

import fixtures from '../../../tests/fixtures/styles/merge.json';
import heading from '../../blocks/heading/block.json';
import image from '../../blocks/image/block.json';
import { withPanels } from '../../extensions/panels/definitions';
import {
	copyStyles,
	mergeStyle,
	pasteStyles,
	styleAttributes,
} from '../attributes';

const HEADING = withPanels( heading );
const IMAGE = withPanels( image );

describe( 'mergeStyle (gemeinsame Fälle mit PHP)', () => {
	it.each( fixtures.cases )( '$name', ( { block, style, merged } ) => {
		expect( mergeStyle( block, style ) ).toEqual( merged );
	} );

	it( 'ohne Stil unverändert', () => {
		const attributes = {};
		expect( mergeStyle( attributes, undefined ) ).toBe( attributes );
	} );
} );

describe( 'styleAttributes', () => {
	it( 'nur Aussehen, ohne Bilder und Transform', () => {
		const names = styleAttributes( HEADING );
		expect( names ).toContain( 'textColor' );
		expect( names ).toContain( 'styleMarginTop' );
		for ( const name of [
			'content',
			'level',
			'customCss',
			'styleBackgroundImage',
			'styleRotate',
		] ) {
			expect( names ).not.toContain( name );
		}
	} );
} );

describe( 'Stile kopieren und einfügen', () => {
	const copied = copyStyles( HEADING, {
		content: 'Text',
		uniqueId: 'abcd1234',
		textColor: '#ff0000',
		styleMarginTop: { desktop: '10px' },
		cf65Style: 'st1l0001',
	} );

	it( 'kopiert nur das Aussehen', () => {
		expect( copied ).toEqual( {
			name: 'cf65/heading',
			attributes: {
				textColor: '#ff0000',
				styleMarginTop: { desktop: '10px' },
				cf65Style: 'st1l0001',
			},
		} );
	} );

	it( 'gleicher Blocktyp: ersetzt das ganze Aussehen', () => {
		const next = pasteStyles( HEADING, copied );
		expect( next ).toMatchObject( copied.attributes );
		expect( 'fontSize' in next && next.fontSize === undefined ).toBe(
			true
		);
		expect( next ).not.toHaveProperty( 'content' );
	} );

	it( 'anderer Blocktyp: nur Gemeinsames, kein Stil', () => {
		expect( pasteStyles( IMAGE, copied ) ).toEqual( {
			styleMarginTop: { desktop: '10px' },
		} );
	} );

	it( 'verwirft Unpassendes', () => {
		expect( pasteStyles( HEADING, null ) ).toBeNull();
		expect( pasteStyles( HEADING, { name: 'x' } ) ).toBeNull();
		expect(
			pasteStyles( IMAGE, {
				name: 'cf65/heading',
				attributes: { styleMarginTop: '10px', url: 'x' },
			} )
		).toBeNull();
	} );
} );
