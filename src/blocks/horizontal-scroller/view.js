/**
 * Frontend (Interactivity API, nur geladen, wenn ein Scroller auf der
 * Seite ist). Direktiven setzt der Server (ScrollerRenderer) nur, wenn
 * Pfeile gewünscht sind; Kontext `{ start, end }` am Wrapper.
 */
// Script-Modul von WordPress (extern, nicht gebündelt; siehe view.asset.php).
// eslint-disable-next-line import/no-extraneous-dependencies
import { getContext, getElement, store } from '@wordpress/interactivity';

import {
	isRtl,
	scrollBehavior,
	scrollEdges,
} from '../../interactivity/scroll-track';

/** Anteil der sichtbaren Breite, um den ein Pfeil scrollt. */
const STEP = 0.8;

/**
 * @param {Element} element Element im Scroller.
 * @return {Element|null} Spur des nächsten Scrollers.
 */
const trackOf = ( element ) =>
	element
		.closest( '.cf65-scroller' )
		?.querySelector( ':scope > .cf65-scroller__track' ) ?? null;

/**
 * @param {number} direction -1 zurück, 1 vor.
 */
function step( direction ) {
	const track = trackOf( getElement().ref );
	if ( ! track ) {
		return;
	}
	const sign = isRtl( track ) ? -1 : 1;
	track.scrollBy( {
		left: direction * sign * track.clientWidth * STEP,
		behavior: scrollBehavior(),
	} );
}

store( 'cf65/scroller', {
	state: {
		get isStatic() {
			const context = getContext();
			return context.start && context.end;
		},
	},
	actions: {
		prev() {
			if ( ! getContext().start ) {
				step( -1 );
			}
		},
		next() {
			if ( ! getContext().end ) {
				step( 1 );
			}
		},
	},
	callbacks: {
		/** Ränder neu bestimmen (beim Start, Scrollen, Ändern der Grösse). */
		update() {
			const track = trackOf( getElement().ref );
			if ( ! track ) {
				return;
			}
			const edges = scrollEdges(
				track.scrollLeft,
				track.scrollWidth,
				track.clientWidth
			);
			const context = getContext();
			context.start = edges.start;
			context.end = edges.end;
		},
	},
} );
