import { describe, expect, it } from 'vitest';

import heading from '../../blocks/heading/block.json';
import subtitle from '../../blocks/subtitle/block.json';
import text from '../../blocks/text/block.json';
import { TEXT_STYLES, textAttributes } from '../text-attributes';

describe( 'Gemeinsame Text-Attribute', () => {
	it.each( [ heading, subtitle, text ] )(
		'$name: jeder Stil wird beim Umwandeln übernommen',
		( { supports } ) => {
			const attrs = new Set(
				supports.cf65.styles.map( ( { attr } ) => attr )
			);
			expect( [ ...attrs ].sort() ).toEqual( [ ...TEXT_STYLES ].sort() );
		}
	);

	it( 'übernimmt Inhalt und Stile, nicht die uniqueId', () => {
		const result = textAttributes( {
			uniqueId: 'abc12345',
			content: 'A',
			lineHeight: { desktop: '1.2' },
		} );
		expect( result ).toMatchObject( {
			content: 'A',
			lineHeight: { desktop: '1.2' },
		} );
		expect( result ).not.toHaveProperty( 'uniqueId' );
	} );
} );
