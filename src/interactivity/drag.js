/**
 * Spur mit gedrückter Maustaste ziehen (Finger und Stift scrollen nativ)
 * und Wischen in einer Spur, die nicht scrollt.
 */
import { isRtl, scrollBehavior, snapDelta } from './scroll-track';

/** So weit (px) muss sich die Maus bewegen, damit ein Klick zum Ziehen wird. */
const THRESHOLD = 5;

/** Spätestens dann rastet die Spur wieder selbst ein (ms). */
const SETTLE = 700;

/** So weit (px) muss ein Wischen gehen, damit es zählt. */
const SWIPE = 40;

const TRACKS = '.cf65-scroller__track, .cf65-carousel__track';

const DRAGGING = 'is-dragging';

/** Hier braucht die Maus ihre übliche Wirkung. */
const CONTROLS =
	'input, textarea, select, button, label, summary, video, audio, iframe, [contenteditable], [role="slider"]';

/**
 * @param {HTMLElement}  track Spur.
 * @param {PointerEvent} event Gedrückte Taste oder Finger.
 * @return {boolean} Ob die Spur die Geste übernimmt.
 */
const isFree = ( track, event ) =>
	event.button === 0 &&
	event.target.closest( TRACKS ) === track &&
	! event.target.closest( CONTROLS );

/** Ziehen ist kein Klick: Links unter der Maus nicht öffnen. */
function swallowClick() {
	const swallow = ( click ) => {
		click.preventDefault();
		click.stopPropagation();
	};
	window.addEventListener( 'click', swallow, true );
	window.setTimeout( () =>
		window.removeEventListener( 'click', swallow, true )
	);
}

/**
 * @param {HTMLElement} track Spur.
 * @return {number} Scroll-Abstand zum nächsten Rastpunkt.
 */
function nearestSnap( track ) {
	const items = [ ...track.children ].filter( ( item ) => item.offsetWidth );
	const { scrollSnapAlign } = items.length
		? window.getComputedStyle( items[ 0 ] )
		: {};
	return snapDelta(
		track.getBoundingClientRect(),
		items.map( ( item ) => item.getBoundingClientRect() ),
		{
			align: scrollSnapAlign,
			rtl: isRtl( track ),
			padding:
				parseFloat(
					window.getComputedStyle( track ).scrollPaddingInlineStart
				) || 0,
		}
	);
}

/**
 * Nach dem Loslassen sanft zum Ziel, erst dann übernimmt das Einrasten des
 * Browsers (sonst springt die Spur).
 *
 * @param {HTMLElement} track Spur.
 * @param {number}      delta Scroll-Abstand zum Ziel.
 */
function settle( track, delta ) {
	if ( Math.abs( delta ) < 1 || scrollBehavior() === 'auto' ) {
		track.scrollBy( { left: delta, behavior: 'instant' } );
		track.classList.remove( DRAGGING );
		return;
	}
	const done = () => {
		window.clearTimeout( timer );
		track.removeEventListener( 'scrollend', done );
		track.removeEventListener( 'pointerdown', done, true );
		track.classList.remove( DRAGGING );
	};
	const timer = window.setTimeout( done, SETTLE );
	track.addEventListener( 'scrollend', done );
	// Neues Ziehen während des Ausrollens.
	track.addEventListener( 'pointerdown', done, true );
	track.scrollBy( { left: delta, behavior: 'smooth' } );
}

/**
 * Spur mit der Maus ziehen.
 *
 * @param {HTMLElement}                  track    Spur.
 * @param {PointerEvent}                 event    Gedrückte Taste in der Spur.
 * @param {(distance: number) => number} [target] Scroll-Abstand zum Ziel nach dem Loslassen; ohne Angabe der nächste Rastpunkt.
 */
export function startDrag( track, event, target = () => nearestSnap( track ) ) {
	if (
		event.pointerType !== 'mouse' ||
		! isFree( track, event ) ||
		track.scrollWidth <= track.clientWidth ||
		// Auf dem Scrollbalken zieht der Browser selbst.
		event.clientY >
			track.getBoundingClientRect().top +
				track.clientTop +
				track.clientHeight
	) {
		return;
	}
	const startX = event.clientX;
	const startLeft = track.scrollLeft;
	let dragged = false;
	let distance = 0;

	const move = ( { clientX } ) => {
		distance = clientX - startX;
		if ( ! dragged && Math.abs( distance ) > THRESHOLD ) {
			dragged = true;
			track.classList.add( DRAGGING );
			track.ownerDocument.defaultView.getSelection()?.removeAllRanges();
		}
		if ( dragged ) {
			track.scrollTo( {
				left: startLeft - distance,
				behavior: 'instant',
			} );
		}
	};
	const stop = () => {
		window.removeEventListener( 'pointermove', move );
		window.removeEventListener( 'pointerup', stop );
		window.removeEventListener( 'pointercancel', stop );
		if ( dragged ) {
			swallowClick();
			settle( track, target( distance ) );
		}
	};
	window.addEventListener( 'pointermove', move );
	window.addEventListener( 'pointerup', stop );
	window.addEventListener( 'pointercancel', stop );
}

/**
 * Wischen in einer Spur, die nicht scrollt (Überblenden).
 *
 * @param {HTMLElement}                 track   Spur.
 * @param {PointerEvent}                event   Finger, Stift oder Maustaste.
 * @param {(direction: number) => void} onSwipe 1 vor, -1 zurück.
 */
export function startSwipe( track, event, onSwipe ) {
	if ( ! isFree( track, event ) ) {
		return;
	}
	const { clientX: startX, pointerId } = event;
	const stop = ( end ) => {
		if ( end.pointerId !== pointerId ) {
			return;
		}
		window.removeEventListener( 'pointerup', stop );
		window.removeEventListener( 'pointercancel', stop );
		const distance = end.clientX - startX;
		if ( end.type === 'pointerup' && Math.abs( distance ) > SWIPE ) {
			swallowClick();
			onSwipe( distance > 0 === isRtl( track ) ? 1 : -1 );
		}
	};
	window.addEventListener( 'pointerup', stop );
	window.addEventListener( 'pointercancel', stop );
}
