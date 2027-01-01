import { expect, it } from 'vitest';

import cases from '../../../../tests/fixtures/carousel/classes.json';
import { runtimeClasses, slidesOn } from '../runtime';

it.each( cases )(
	'Klassen wie auf dem Server: $attributes',
	( { attributes, classes } ) =>
		expect( runtimeClasses( attributes ) ).toEqual( classes )
);

it( 'Folien nebeneinander: kleinere Geräte erben, Überblenden zeigt eine', () => {
	const slidesToShow = { desktop: '3', tablet: '2' };
	expect( slidesOn( { slidesToShow }, 'desktop' ) ).toBe( 3 );
	expect( slidesOn( { slidesToShow }, 'mobile' ) ).toBe( 2 );
	expect( slidesOn( {}, 'tablet' ) ).toBe( 1 );
	expect( slidesOn( { slidesToShow: { desktop: 'x' } }, 'desktop' ) ).toBe(
		1
	);
	expect( slidesOn( { slidesToShow, transition: 'fade' }, 'desktop' ) ).toBe(
		1
	);
} );
