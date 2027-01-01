import { expect, it } from 'vitest';

import cases from '../../../../tests/fixtures/scroller/classes.json';
import { runtimeClasses } from '../runtime';

it.each( cases )(
	'Klassen wie auf dem Server: $attributes',
	( { attributes, classes } ) =>
		expect( runtimeClasses( attributes ) ).toEqual( classes )
);
