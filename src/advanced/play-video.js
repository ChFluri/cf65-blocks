/**
 * Steuerung der Hintergrundvideos im Frontend.
 */

/**
 * Ob Videos von selbst starten dürfen: nicht bei reduzierter Bewegung oder
 * im Datensparmodus.
 *
 * @param {Window} win Fenster.
 * @return {boolean} Erlaubt.
 */
export const mayAutoplay = ( win ) =>
	! win.matchMedia?.( '(prefers-reduced-motion: reduce)' ).matches &&
	! win.navigator?.connection?.saveData;

/**
 * Startet ein Video, sobald es sichtbar ist, und hält es ausserhalb des
 * Fensters an. Der Knopf hält es ganz an oder startet es wieder.
 *
 * @param {HTMLVideoElement}  video  Video.
 * @param {HTMLButtonElement} button Pause-Knopf.
 * @param {Window}            win    Fenster.
 */
export function controlVideo( video, button, win = window ) {
	let wanted = mayAutoplay( win );
	let visible = ! ( 'IntersectionObserver' in win );

	// `muted` als Eigenschaft: Nur stumme Videos starten ohne Klick.
	video.muted = true;

	const show = () => {
		button.classList.toggle( 'is-paused', ! wanted );
		button.setAttribute(
			'aria-label',
			wanted ? button.dataset.pause : button.dataset.play
		);
	};
	const update = () => {
		if ( wanted && visible ) {
			video.play()?.catch( ( error ) => {
				// Der Browser erlaubt es nicht (z. B. Energiesparmodus).
				if ( error?.name === 'NotAllowedError' ) {
					wanted = false;
					show();
				}
			} );
		} else {
			video.pause();
		}
	};

	button.addEventListener( 'click', () => {
		wanted = ! wanted;
		show();
		update();
	} );
	show();
	button.hidden = false;

	if ( visible ) {
		update();
		return;
	}
	new win.IntersectionObserver( ( entries ) => {
		visible = entries[ entries.length - 1 ].isIntersecting;
		update();
	} ).observe( video );
}

/**
 * @param {Document} doc Dokument.
 */
export function startVideos( doc = document ) {
	doc.querySelectorAll( '.cf65-bg-video__media' ).forEach( ( video ) => {
		const button = video.nextElementSibling;
		if ( button?.matches( '.cf65-bg-video__toggle' ) ) {
			controlVideo( video, button, doc.defaultView ?? window );
		}
	} );
}
