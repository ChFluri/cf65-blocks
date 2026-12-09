import { afterEach, describe, expect, it } from 'vitest';

import { isPanelHidden } from '../roles';

/** @param {Object} config `cf65BlocksConfig` (Tests laufen ohne DOM). */
const configure = ( config ) => {
	globalThis.window = { cf65BlocksConfig: config };
};

describe( 'isPanelHidden', () => {
	afterEach( () => {
		delete globalThis.window;
	} );

	it( 'zeigt ohne Konfiguration alles', () => {
		expect( isPanelHidden( 'customCss' ) ).toBe( false );
		configure( { hiddenPanels: 'kaputt' } );
		expect( isPanelHidden( 'customCss' ) ).toBe( false );
	} );

	it( 'blendet gelistete Panels aus', () => {
		configure( { hiddenPanels: [ 'customCss', 'motion' ] } );
		expect( isPanelHidden( 'customCss' ) ).toBe( true );
		expect( isPanelHidden( 'motion' ) ).toBe( true );
		expect( isPanelHidden( 'dynamic' ) ).toBe( false );
	} );
} );
