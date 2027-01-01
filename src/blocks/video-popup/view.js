/**
 * Frontend (Interactivity API, nur geladen, wenn ein Video Popup auf der
 * Seite ist).
 *
 * Kontext vom Server (VideoPopupRenderer): `{ src, kind, title }`, bei
 * Dateien auch `loop`, `noDownload`, `noFullscreen`, mit der geprüften Player-Adresse. Der Player (iframe bzw. `<video>`) entsteht erst
 * beim Klick und wird beim Schliessen entfernt – vorher und nachher gibt es
 * keine Verbindung zum Anbieter. Der native `<dialog>` hält den Fokus,
 * schliesst mit Escape und gibt den Fokus an den Link zurück.
 */
// Script-Modul von WordPress (extern, nicht gebündelt; siehe view.asset.php).
// eslint-disable-next-line import/no-extraneous-dependencies
import { getContext, getElement, store } from '@wordpress/interactivity';

import { playerUrl } from './player-url';

/**
 * @param {Element} element Element im Block.
 * @return {{dialog: HTMLDialogElement, frame: Element}|null} Teile oder null.
 */
function partsOf( element ) {
	const root = element.closest( '.cf65-video-popup' );
	const dialog = root?.querySelector( ':scope > dialog' );
	const frame = dialog?.querySelector( '.cf65-video-popup__frame' );
	return dialog && frame && typeof dialog.showModal === 'function'
		? { dialog, frame }
		: null;
}

/**
 * Player-Element.
 *
 * @param {Object} context Kontext (siehe oben).
 * @return {HTMLElement|null} iframe oder video; null bei ungültiger Adresse.
 */
function createPlayer( context ) {
	const src = playerUrl( context.kind, context.src, window.location.href );
	if ( ! src ) {
		return null;
	}
	if ( context.kind === 'video' ) {
		const video = document.createElement( 'video' );
		video.src = src;
		video.controls = true;
		video.autoplay = true;
		video.playsInline = true;
		video.loop = context.loop === true;
		const hidden = [
			context.noDownload === true && 'nodownload',
			context.noFullscreen === true && 'nofullscreen',
		].filter( Boolean );
		if ( hidden.length ) {
			video.setAttribute( 'controlslist', hidden.join( ' ' ) );
		}
		return video;
	}
	const iframe = document.createElement( 'iframe' );
	iframe.src = src;
	iframe.title = String( context.title ?? '' );
	iframe.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
	iframe.allowFullscreen = true;
	iframe.referrerPolicy = 'strict-origin-when-cross-origin';
	return iframe;
}

store( 'cf65/video-popup', {
	actions: {
		/**
		 * @param {MouseEvent} event Klick auf den Link.
		 */
		open( event ) {
			// Neuer Tab / Fenster: Link normal öffnen lassen.
			if (
				event.button !== 0 ||
				event.ctrlKey ||
				event.metaKey ||
				event.shiftKey ||
				event.altKey
			) {
				return;
			}
			const parts = partsOf( getElement().ref );
			const player = parts && createPlayer( getContext() );
			if ( ! player ) {
				return;
			}
			event.preventDefault();
			parts.frame.replaceChildren( player );
			parts.dialog.showModal();
		},
		close() {
			partsOf( getElement().ref )?.dialog.close();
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
		/** Nach dem Schliessen (auch per Escape): Player entfernen. */
		closed() {
			partsOf( getElement().ref )?.frame.replaceChildren();
		},
	},
} );
