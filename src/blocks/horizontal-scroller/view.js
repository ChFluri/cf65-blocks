/**
 * Frontend (Interactivity API, nur geladen, wenn ein Scroller auf der
 * Seite ist). Direktiven setzt der Server (ScrollerRenderer) nur mit
 * Pfeilen oder Ziehen mit der Maus; Kontext `{ start, end }` am Wrapper,
 * dazu `item`, wenn ein Pfeil um ein Element scrollt.
 */
// Script-Modul von WordPress (extern, nicht gebündelt; siehe view.asset.php).
// eslint-disable-next-line import/no-extraneous-dependencies
import { getContext, getElement, store } from '@wordpress/interactivity';

import { startDrag } from '../../interactivity/drag';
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
 * Strecke für einen Klick auf den Pfeil.
 *
 * @param {Element} track Spur.
 * @return {number} Pixel.
 */
function distance( track ) {
	const [ first, second ] = [ ...track.children ].filter(
		( item ) => item.offsetWidth
	);
	return getContext().item && second
		? Math.abs(
				second.getBoundingClientRect().left -
					first.getBoundingClientRect().left
			)
		: track.clientWidth * STEP;
}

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
		left: direction * sign * distance( track ),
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
		grab( event ) {
			startDrag( getElement().ref, event );
		},
		/**
		 * Bilder und Links nicht als Datei ziehen.
		 *
		 * @param {DragEvent} event Beginn des Ziehens.
		 */
		noDrag( event ) {
			event.preventDefault();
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
