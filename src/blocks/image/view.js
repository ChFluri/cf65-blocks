/**
 * Lightbox im Frontend (Interactivity API). Der Server lädt das Modul nur
 * für Bilder mit Lightbox (includes/Blocks/ImageRenderer.php).
 *
 * Das grosse Bild entsteht erst beim Klick. Ohne JavaScript öffnet der Link
 * die Bilddatei. Fokus, Escape und Rückkehr regelt der native `<dialog>`.
 */
// Script-Modul von WordPress (extern, nicht gebündelt; siehe view.asset.php).
// eslint-disable-next-line import/no-extraneous-dependencies
import { getElement, store } from '@wordpress/interactivity';

store( 'cf65/image', {
	actions: {
		/**
		 * @param {MouseEvent} event Klick auf das Bild.
		 */
		open( event ) {
			const { ref } = getElement();
			const root = ref.closest( '.cf65-image' );
			const dialog = root?.querySelector( ':scope > dialog' );
			const frame = dialog?.querySelector( '.cf65-lightbox__frame' );
			// Neuer Tab / Fenster: Link normal öffnen lassen.
			if (
				! frame ||
				event.button !== 0 ||
				event.ctrlKey ||
				event.metaKey ||
				event.shiftKey ||
				event.altKey
			) {
				return;
			}
			event.preventDefault();
			const image = document.createElement( 'img' );
			image.src = ref.href;
			image.alt = ref.querySelector( 'img' )?.alt ?? '';
			frame.replaceChildren( image );
			const caption = root.querySelector( '.cf65-image__caption' );
			if ( caption?.textContent ) {
				const text = document.createElement( 'p' );
				text.textContent = caption.textContent;
				frame.append( text );
			}
			dialog.showModal();
		},
		close() {
			getElement().ref.closest( 'dialog' ).close();
		},
		/**
		 * Klick auf den abgedunkelten Hintergrund schliesst.
		 *
		 * @param {MouseEvent} event Klick im Dialog.
		 */
		backdrop( event ) {
			const { ref } = getElement();
			if ( event.target === ref ) {
				ref.close();
			}
		},
	},
} );
