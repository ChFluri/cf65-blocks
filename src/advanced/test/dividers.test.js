import { describe, expect, it } from 'vitest';

import fixtures from '../../../tests/fixtures/advanced/dividers.json';
import { dividerLayers, sanitizeDividers } from '../dividers';
import { DIVIDER_SHAPES } from '../shapes';

/**
 * PHP liefert eine leere Lage als `[]` (json_decode); in JS ist das `{}`.
 *
 * @param {unknown} value Erwarteter Wert aus der Fixture.
 * @return {unknown} Für JS normalisiert.
 */
const forJs = ( value ) =>
	value === null
		? null
		: Object.fromEntries(
				Object.entries( value ).map( ( [ position, layers ] ) => [
					position,
					layers.map( ( layer ) =>
						Array.isArray( layer ) ? {} : layer
					),
				] )
			);

describe( 'Shape Divider (gemeinsame Fälle mit PHP)', () => {
	it.each( fixtures.cases )( '$name', ( { input, sanitized, layers } ) => {
		expect( sanitizeDividers( input ) ).toEqual( forJs( sanitized ) );
		const result = dividerLayers( input );
		const expected = Object.fromEntries(
			Object.entries( layers ).map( ( [ position, list ] ) => [
				position,
				list.map( ( { shape, classes, style } ) => ( {
					path: DIVIDER_SHAPES[ shape ],
					classes,
					style,
				} ) ),
			] )
		);
		const actual = Object.fromEntries(
			Object.entries( result ).map( ( [ position, list ] ) => [
				position,
				list.map( ( { path, classes, style } ) => ( {
					path,
					classes,
					style,
				} ) ),
			] )
		);
		expect( actual ).toEqual( expected );
	} );

	it( 'liefert den Stil auch als Objekt (Editor)', () => {
		expect(
			dividerLayers( {
				top: [
					{ color: '#000', opacity: 0.5, height: { mobile: '2rem' } },
				],
			} ).top[ 0 ].vars
		).toEqual( { fill: '#000', opacity: '0.5', '--cf65-dv-h-m': '2rem' } );
	} );
} );
