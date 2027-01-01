/**
 * Frontend (Interactivity API, nur geladen, wenn ein Carousel auf der
 * Seite ist).
 *
 * Markup und Startzustand liefert der Server (CarouselRenderer): der
 * Wrapper hat den Kontext `{ current, count, last }`, dazu je nach
 * Einstellung `fade`, `loop`, `drag` und für den automatischen Wechsel
 * `playing`, `hold` und `speed`; jeder Punkt hat `{ index }`.
 *
 * Gleiten scrollt nativ (Wischen, Trackpad, Pfeiltasten in der fokussierten
 * Spur); Pfeile und Punkte scrollen die Spur, und beim Scrollen folgt
 * `current` der vordersten sichtbaren Folie. Beim Überblenden liegen die
 * Folien aufeinander, sichtbar ist die mit der Klasse `is-current`.
 */
// Script-Modul von WordPress (extern, nicht gebündelt; siehe view.asset.php).
// eslint-disable-next-line import/no-extraneous-dependencies
import { getContext, getElement, store } from '@wordpress/interactivity';

import { startDrag, startSwipe } from '../../interactivity/drag';
import {
	dragSteps,
	isRtl,
	nearestIndex,
	offsetTo,
	scrollBehavior,
} from '../../interactivity/scroll-track';

/**
 * Spur und Folien eines Carousels (ohne die verschachtelter).
 *
 * @param {Element} element Element im Carousel.
 * @return {{root: Element, track: Element, slides: Element[]}|null} Teile oder null.
 */
function partsOf( element ) {
	const root = element.closest( '.cf65-carousel' );
	const track = root?.querySelector( ':scope > .cf65-carousel__track' );
	if ( ! track ) {
		return null;
	}
	return {
		root,
		track,
		slides: Array.from(
			track.querySelectorAll( ':scope > .cf65-carousel-slide' )
		),
	};
}

const clamp = ( index, { last } ) => Math.max( 0, Math.min( index, last ) );

/**
 * Scroll-Abstand, der eine Folie an den Anfang der Spur bringt.
 *
 * @param {{track: Element, slides: Element[]}} parts Teile.
 * @param {number}                              index Folie.
 * @return {number} Pixel.
 */
const distanceTo = ( { track, slides }, index ) =>
	offsetTo(
		track.getBoundingClientRect(),
		slides[ index ].getBoundingClientRect(),
		isRtl( track )
	);

/**
 * Zeigt eine Folie und merkt sie als aktuell.
 *
 * @param {Element} element Element im Carousel.
 * @param {Object}  context Kontext des Carousels.
 * @param {number}  index   Gewünschte Folie.
 */
function go( element, context, index ) {
	const parts = partsOf( element );
	if ( ! parts || parts.slides.length === 0 ) {
		return;
	}
	const target = clamp( index, context );
	context.current = target;
	if ( context.fade ) {
		return;
	}
	parts.track.scrollTo( {
		left: parts.track.scrollLeft + distanceTo( parts, target ),
		behavior: scrollBehavior(),
	} );
}

/**
 * Eine Folie weiter oder zurück, in der Schleife über das Ende hinaus.
 *
 * @param {Element} element   Element im Carousel.
 * @param {Object}  context   Kontext des Carousels.
 * @param {number}  direction 1 vor, -1 zurück.
 */
function step( element, context, direction ) {
	const { current, last, loop } = context;
	const next = current + direction;
	if ( next >= 0 && next <= last ) {
		go( element, context, next );
	} else if ( loop ) {
		go( element, context, next < 0 ? last : 0 );
	}
}

const { state } = store( 'cf65/carousel', {
	state: {
		get isCurrent() {
			const context = getContext();
			return context.current === context.index;
		},
		get isFirst() {
			const { current, loop } = getContext();
			return ! loop && current <= 0;
		},
		get isLast() {
			const { current, last, loop } = getContext();
			return ! loop && current >= last;
		},
		/** Alle Folien sind gleichzeitig sichtbar. */
		get isStatic() {
			return getContext().last < 1;
		},
		/** Punkt ohne eigene Stellung, weil mehrere Folien sichtbar sind. */
		get isBeyond() {
			const { index, last } = getContext();
			return index > last;
		},
		get isPaused() {
			return ! getContext().playing;
		},
		get toggleLabel() {
			return getContext().playing ? state.pauseLabel : state.playLabel;
		},
		/** Von selbst wechselnde Folien nicht ansagen. */
		get live() {
			return getContext().playing ? 'off' : 'polite';
		},
	},
	actions: {
		prev() {
			step( getElement().ref, getContext(), -1 );
		},
		next() {
			step( getElement().ref, getContext(), 1 );
		},
		goTo() {
			const context = getContext();
			go( getElement().ref, context, context.index );
		},
		toggle() {
			const context = getContext();
			context.playing = ! context.playing;
			if ( context.playing ) {
				// Ausdrücklich gestartet: nicht auf die Maus warten.
				context.hold = false;
			}
		},
		/**
		 * Anhalten, solange die Maus darüber ist oder der Tastaturfokus
		 * darin steht.
		 *
		 * @param {Event} event Maus oder Fokus kommt oder geht.
		 */
		hold( event ) {
			const { ref } = getElement();
			const hovered =
				event.type !== 'pointerleave' &&
				window.matchMedia( '(hover: hover)' ).matches &&
				ref.matches( ':hover' );
			getContext().hold =
				hovered || !! ref.querySelector( ':focus-visible' );
		},
		/**
		 * Ziehen mit der Maus (Gleiten).
		 *
		 * @param {PointerEvent} event Gedrückte Taste.
		 */
		grab( event ) {
			const parts = partsOf( getElement().ref );
			if ( ! parts?.slides.length ) {
				return;
			}
			const context = getContext();
			const { track, slides } = parts;
			const start = context.current;
			const size =
				slides.length > 1
					? Math.abs(
							slides[ 1 ].getBoundingClientRect().left -
								slides[ 0 ].getBoundingClientRect().left
						)
					: track.clientWidth;
			startDrag( track, event, ( distance ) => {
				const travel = isRtl( track ) ? distance : -distance;
				return distanceTo(
					parts,
					clamp( start + dragSteps( travel, size ), context )
				);
			} );
		},
		/**
		 * Wischen (Überblenden): immer mit dem Finger, mit der Maus nur auf
		 * Wunsch.
		 *
		 * @param {PointerEvent} event Finger oder Maustaste.
		 */
		swipe( event ) {
			const context = getContext();
			const { ref } = getElement();
			if ( event.pointerType !== 'mouse' || context.drag ) {
				startSwipe( ref, event, ( direction ) =>
					step( ref, context, direction )
				);
			}
		},
		/**
		 * Pfeiltasten in der fokussierten Spur (Überblenden).
		 *
		 * @param {KeyboardEvent} event Taste.
		 */
		key( event ) {
			const { ref } = getElement();
			const direction = { ArrowLeft: -1, ArrowRight: 1 }[ event.key ];
			if ( direction && event.target === ref ) {
				event.preventDefault();
				step(
					ref,
					getContext(),
					isRtl( ref ) ? -direction : direction
				);
			}
		},
		/**
		 * Bilder und Links nicht als Datei ziehen.
		 *
		 * @param {DragEvent} event Beginn des Ziehens.
		 */
		noDrag( event ) {
			event.preventDefault();
		},
	},
	callbacks: {
		/** Wer weniger Bewegung wünscht, startet den Wechsel selbst. */
		init() {
			if ( scrollBehavior() === 'auto' ) {
				getContext().playing = false;
			}
		},
		/** Wie viele Folien auf diesem Gerät nebeneinander stehen. */
		measure() {
			const context = getContext();
			const visible = Math.round(
				Number(
					window
						.getComputedStyle( getElement().ref )
						.getPropertyValue( '--cf65-carousel-count' )
				)
			);
			context.last = Math.max( 0, context.count - ( visible || 1 ) );
			context.current = clamp( context.current, context );
		},
		/** Nach dem Scrollen: die vorderste sichtbare Folie wird die aktuelle. */
		sync() {
			const parts = partsOf( getElement().ref );
			if ( ! parts?.slides.length ) {
				return;
			}
			const context = getContext();
			const { left, right } = parts.track.getBoundingClientRect();
			const rects = parts.slides.map( ( slide ) =>
				slide.getBoundingClientRect()
			);
			const width = rects[ 0 ].right - rects[ 0 ].left;
			context.current = clamp(
				nearestIndex(
					isRtl( parts.track )
						? { left: right - width, right }
						: { left, right: left + width },
					rects
				),
				context
			);
		},
		/** Überblenden: nur die aktuelle Folie ist sichtbar und bedienbar. */
		reveal() {
			const { current } = getContext();
			partsOf( getElement().ref )?.slides.forEach( ( slide, index ) =>
				slide.classList.toggle( 'is-current', index === current )
			);
		},
		/**
		 * Automatischer Wechsel. Liest `current`, damit die Zeit nach jedem
		 * Wechsel neu beginnt.
		 *
		 * @return {(() => void)|undefined} Aufräumen.
		 */
		autoplay() {
			const context = getContext();
			const { playing, hold, speed, last, current } = context;
			if ( ! playing || hold || last < 1 || current < 0 ) {
				return undefined;
			}
			const { ref } = getElement();
			const timer = window.setInterval( () => {
				if ( ! ref.ownerDocument.hidden ) {
					step( ref, context, 1 );
				}
			}, speed );
			return () => window.clearInterval( timer );
		},
	},
} );
