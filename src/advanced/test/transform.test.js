import { describe, expect, it } from 'vitest';

import { transformClasses, transformState } from '../transform';

describe( 'Transform-Klassen (wie AdvancedRenderer::transform_state)', () => {
	it( 'Ursprung allein bewirkt nichts', () => {
		expect(
			transformState( { styleTransformOrigin: 'top left' } )
		).toEqual( { normal: false, hover: false } );
		expect( transformClasses( {} ) ).toEqual( [] );
	} );

	it( 'erkennt gültige Werte pro Gerät', () => {
		expect( transformState( { styleRotate: { mobile: '3deg' } } ) ).toEqual(
			{ normal: true, hover: false }
		);
		expect(
			transformClasses( { styleTranslateX: { desktop: '10px' } } )
		).toEqual( [ 'cf65-transform' ] );
	} );

	it( 'Hover allein: beide Klassen; ungültige Werte zählen nicht', () => {
		const attributes = {
			styleScaleHover: '1.1',
			styleRotate: { desktop: '3' },
			styleSkewX: '5deg',
		};
		expect( transformState( attributes ) ).toEqual( {
			normal: false,
			hover: true,
		} );
		expect( transformClasses( attributes ) ).toEqual( [
			'cf65-transform',
			'cf65-transform-hover',
		] );
	} );
} );
