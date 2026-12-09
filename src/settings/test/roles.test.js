import { describe, expect, it } from 'vitest';

import { isAllowed, setAllowed } from '../roles';

describe( 'Role-Manager-Sperrlisten', () => {
	it( 'erlaubt ohne Eintrag alles', () => {
		expect( isAllowed( {}, 'editor', 'blocks', 'cf65/map' ) ).toBe( true );
		expect( isAllowed( undefined, 'editor', 'panels', 'motion' ) ).toBe(
			true
		);
	} );

	it( 'sperrt und erlaubt einzeln und gesammelt', () => {
		let config = setAllowed(
			{},
			'editor',
			'blocks',
			[ 'cf65/map', 'cf65/hero' ],
			false
		);
		expect( config ).toEqual( {
			editor: { blocks: [ 'cf65/hero', 'cf65/map' ], panels: [] },
		} );
		expect( isAllowed( config, 'editor', 'blocks', 'cf65/map' ) ).toBe(
			false
		);
		config = setAllowed(
			config,
			'editor',
			'panels',
			[ 'customCss' ],
			false
		);
		config = setAllowed( config, 'editor', 'blocks', [ 'cf65/map' ], true );
		expect( config.editor ).toEqual( {
			blocks: [ 'cf65/hero' ],
			panels: [ 'customCss' ],
		} );
	} );

	it( 'entfernt Rollen ohne Sperren und lässt andere unberührt', () => {
		const author = { blocks: [ 'cf65/map' ], panels: [] };
		const config = setAllowed(
			{ editor: { blocks: [ 'cf65/map' ], panels: [] }, author },
			'editor',
			'blocks',
			[ 'cf65/map' ],
			true
		);
		expect( config ).toEqual( { author } );
	} );
} );
