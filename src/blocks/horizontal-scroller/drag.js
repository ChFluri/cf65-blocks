/**
 * Spur mit gedrückter Maustaste ziehen. Finger und Stift scrollen nativ.
 */
import {
	isRtl,
	scrollBehavior,
	snapDelta,
} from '../../interactivity/scroll-track';

/** So weit (px) muss sich die Maus bewegen, damit ein Klick zum Ziehen wird. */
const THRESHOLD = 5;

/** Spätestens dann rastet die Spur wieder selbst ein (ms). */
const SETTLE = 700;

const DRAGGING = 'is-dragging';

/** Hier braucht die Maus ihre übliche Wirkung. */
const CONTROLS =
	'input, textarea, select, button, label, summary, video, audio, iframe, [contenteditable], [role="slider"]';

/**
 * Nach dem Loslassen sanft zum nächsten Element, erst dann übernimmt das
 * Einrasten des Browsers (sonst springt die Spur).
 *
 * @param {HTMLElement} track Spur.
 */
function settle( track ) {
	const items = [ ...track.children ].filter( ( item ) => item.offsetWidth );
	const { scrollSnapAlign } = items.length
		? window.getComputedStyle( items[ 0 ] )
		: {};
	const delta = snapDelta(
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
	if ( Math.abs( delta ) < 1 || scrollBehavior() === 'auto' ) {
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
 * @param {HTMLElement}  track Spur.
 * @param {PointerEvent} event Gedrückte Taste in der Spur.
 */
export function startDrag( track, event ) {
	if (
		event.pointerType !== 'mouse' ||
		event.button !== 0 ||
		track.scrollWidth <= track.clientWidth ||
		event.target.closest( '.cf65-scroller__track' ) !== track ||
		event.target.closest( CONTROLS ) ||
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

	const move = ( { clientX } ) => {
		const distance = clientX - startX;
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
	// Ziehen ist kein Klick: Links unter der Maus nicht öffnen.
	const swallow = ( click ) => {
		click.preventDefault();
		click.stopPropagation();
	};
	const stop = () => {
		window.removeEventListener( 'pointermove', move );
		window.removeEventListener( 'pointerup', stop );
		window.removeEventListener( 'pointercancel', stop );
		if ( dragged ) {
			window.addEventListener( 'click', swallow, true );
			window.setTimeout( () =>
				window.removeEventListener( 'click', swallow, true )
			);
			settle( track );
		}
	};
	window.addEventListener( 'pointermove', move );
	window.addEventListener( 'pointerup', stop );
	window.addEventListener( 'pointercancel', stop );
}
