/**
 * Bedienelemente der Seitenleiste: Regler und Einheit, Wert pro Gerät,
 * Hover-Umschalter, Icon-Auswahl, nur ein offenes Panel.
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

test.describe( 'Seitenleiste', () => {
	test( 'Werte setzen und zurücksetzen', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( { name: 'cf65/heading' } );
		await editor.openDocumentSettingsSidebar();
		const sidebar = page.locator( '.cf65-inspector-tabs' );
		const attribute = ( name ) =>
			page.evaluate(
				( key ) =>
					window.wp.data
						.select( 'core/block-editor' )
						.getSelectedBlock().attributes[ key ],
				name
			);
		const open = sidebar.locator(
			'.components-panel__body-toggle[aria-expanded="true"]'
		);

		// Icon-Auswahl; nochmals klicken = Standard.
		const center = sidebar.getByRole( 'button', { name: 'Zentriert' } );
		await center.click();
		await expect( center ).toHaveAttribute( 'aria-pressed', 'true' );
		expect( await attribute( 'textAlign' ) ).toEqual( {
			desktop: 'center',
		} );
		await center.click();
		expect( await attribute( 'textAlign' ) ).toBeUndefined();

		// Einheit vor der Zahl wählen, dann Regler und Zurücksetzen.
		await sidebar.getByRole( 'tab', { name: 'Style' } ).click();
		await expect( open ).toHaveText( [ 'Typografie' ] );
		const size = sidebar.getByRole( 'group', { name: 'Schriftgrösse' } );
		const number = size.getByRole( 'spinbutton', {
			name: 'Schriftgrösse',
			exact: true,
		} );
		await size.getByLabel( 'Einheit' ).selectOption( 'rem' );
		await number.fill( '2' );
		expect( await attribute( 'fontSize' ) ).toEqual( { desktop: '2rem' } );
		await size
			.getByRole( 'slider', { name: 'Schriftgrösse, Regler' } )
			.press( 'ArrowRight' );
		expect( await attribute( 'fontSize' ) ).toEqual( {
			desktop: '2.1rem',
		} );

		// Tablet zeigt den geerbten Wert als Platzhalter.
		await size.getByRole( 'group', { name: 'Gerät' } ).hover();
		await size.getByRole( 'button', { name: 'Tablet' } ).click();
		await expect( number ).toHaveValue( '' );
		await expect( number ).toHaveAttribute( 'placeholder', '2.1' );
		await number.fill( '1.5' );
		expect( await attribute( 'fontSize' ) ).toEqual( {
			desktop: '2.1rem',
			tablet: '1.5rem',
		} );
		await size.getByRole( 'button', { name: 'Zurücksetzen' } ).click();
		expect( await attribute( 'fontSize' ) ).toEqual( {
			desktop: '2.1rem',
		} );

		// Ein Panel öffnen schliesst das andere; Farbe bei Hover.
		await sidebar
			.getByRole( 'button', { name: 'Farben', exact: true } )
			.click();
		await expect( open ).toHaveText( [ 'Farben' ] );
		await sidebar
			.getByRole( 'button', { name: 'Hover bearbeiten' } )
			.first() // Textfarbe; darunter Verlauf und Textschatten.
			.click();
		await sidebar
			.getByRole( 'button', { name: 'Text (Hover)', exact: true } )
			.click();
		await page
			.locator( '.cf65-color__popover' )
			.getByRole( 'option' )
			.first()
			.click();
		expect( await attribute( 'textColorHover' ) ).toBeTruthy();
		expect( await attribute( 'textColor' ) ).toBeUndefined();
	} );
} );
