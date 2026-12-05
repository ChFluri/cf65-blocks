/**
 * Frontend (Interactivity API, nur geladen, wenn ein Carousel auf der
 * Seite ist).
 *
 * Markup und Startzustand liefert der Server (CarouselRenderer): der
 * Wrapper hat den Kontext `{ current, count }`, jeder Punkt `{ index }`.
 * Gescrollt wird nativ (Wischen, Trackpad, Pfeiltasten in der fokussierten
 * Spur); die Pfeile und Punkte scrollen die Spur, und beim Scrollen folgt
 * `current` der sichtbaren Folie.
 */
// Script-Modul von WordPress (extern, nicht gebündelt; siehe view.asset.php).
// eslint-disable-next-line import/no-extraneous-dependencies
import { getContext, getElement, store } from '@wordpress/interactivity';

import {
	isRtl,
	nearestIndex,
	offsetTo,
	scrollBehavior,
} from '../../interactivity/scroll-track';

/**
 * Spur und Folien eines Carousels (ohne die verschachtelter).
 *
 * @param {Element} element Element im Carousel.
 * @return {{track: Element, slides: Element[]}|null} Teile oder null.
 */
function partsOf( element ) {
	const root = element.closest( '.cf65-carousel' );
	const track = root?.querySelector( ':scope > .cf65-carousel__track' );
	if ( ! track ) {
		return null;
	}
	return {
		track,
		slides: Array.from(
			track.querySelectorAll( ':scope > .cf65-carousel-slide' )
		),
	};
}

/**
 * Scrollt zur Folie und merkt sie als aktuell.
 *
 * @param {Object} context Kontext des Carousels.
 * @param {number} index   Gewünschte Folie.
 */
function go( context, index ) {
	const parts = partsOf( getElement().ref );
	if ( ! parts || parts.slides.length === 0 ) {
		return;
	}
	const target = Math.max( 0, Math.min( index, parts.slides.length - 1 ) );
	context.current = target;
	parts.track.scrollBy( {
		left: offsetTo(
			parts.track.getBoundingClientRect(),
			parts.slides[ target ].getBoundingClientRect(),
			isRtl( parts.track )
		),
		behavior: scrollBehavior(),
	} );
}

const { state } = store( 'cf65/carousel', {
	state: {
		get isCurrent() {
			const context = getContext();
			return context.current === context.index;
		},
		get isFirst() {
			return getContext().current <= 0;
		},
		get isLast() {
			const context = getContext();
			return context.current >= context.count - 1;
		},
	},
	actions: {
		prev() {
			if ( ! state.isFirst ) {
				const context = getContext();
				go( context, context.current - 1 );
			}
		},
		next() {
			if ( ! state.isLast ) {
				const context = getContext();
				go( context, context.current + 1 );
			}
		},
		goTo() {
			const context = getContext();
			go( context, context.index );
		},
	},
	callbacks: {
		/** Nach dem Scrollen: die sichtbare Folie wird die aktuelle. */
		sync() {
			const parts = partsOf( getElement().ref );
			if ( ! parts ) {
				return;
			}
			getContext().current = nearestIndex(
				parts.track.getBoundingClientRect(),
				parts.slides.map( ( slide ) => slide.getBoundingClientRect() )
			);
		},
	},
} );
