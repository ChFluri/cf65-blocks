import { describe, expect, it } from 'vitest';

import { changeDirection } from '../../blocks/column/direction';
import { inheritedLength } from '../cascade';

describe( 'inheritedLength', () => {
	const side = { attribute: 'paddingTop', shared: 'padding' };

	it( 'folgt der Kaskade im CSS', () => {
		const attributes = {
			padding: { desktop: '10px', mobile: '5px' },
			paddingTop: { desktop: '40px' },
		};
		expect( inheritedLength( attributes, side, 'desktop' ) ).toBe( '10px' );
		expect( inheritedLength( attributes, side, 'tablet' ) ).toBe( '40px' );
		expect( inheritedLength( attributes, side, 'mobile' ) ).toBe( '5px' );
		expect( inheritedLength( {}, side, 'mobile' ) ).toBeUndefined();
	} );

	it( 'gemeinsamer Wert ohne Geräte gilt ab Desktop', () => {
		const attributes = {
			padding: '3px',
			paddingTop: { tablet: '1px' },
		};
		expect( inheritedLength( attributes, side, 'desktop' ) ).toBe( '3px' );
		expect( inheritedLength( attributes, side, 'tablet' ) ).toBe( '3px' );
		expect( inheritedLength( attributes, side, 'mobile' ) ).toBe( '1px' );
	} );

	it( 'ohne Geräte gilt der gemeinsame Wert', () => {
		expect(
			inheritedLength( { padding: '8px' }, side, 'desktop', false )
		).toBe( '8px' );
	} );
} );

describe( 'changeDirection', () => {
	it( 'waagrecht bleibt waagrecht, unpassende Werte entfallen', () => {
		expect(
			changeDirection(
				{
					alignItems: { desktop: 'center', mobile: 'stretch' },
					justifyContent: { desktop: 'space-between' },
					contentWidth: { desktop: '600px' },
				},
				'row'
			)
		).toEqual( {
			innerDirection: 'row',
			justifyContent: { desktop: 'center' },
			alignItems: undefined,
			contentWidth: undefined,
			contentPosition: undefined,
			lastToEnd: undefined,
		} );
	} );

	it( 'Standard und untereinander sind dasselbe', () => {
		expect(
			changeDirection( { alignItems: { desktop: 'center' } }, 'column' )
		).toEqual( { innerDirection: 'column' } );
	} );
} );
