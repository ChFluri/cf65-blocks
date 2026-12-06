/**
 * Frontend der Motion Effects (UMSETZPLAN Kap. 4.5).
 *
 * - Einblenden (`.cf65-motion-in`): beim ersten Sichtbarwerden die Klasse
 *   `is-cf65-in` setzen – das CSS startet dann die Animation (einmalig).
 * - Scrollen (`.cf65-motion-scroll`): Browser mit `animation-timeline: view()`
 *   brauchen kein Skript. Sonst setzt das Skript den Fortschritt `--cf65-p`
 *   (0–1) und Klasse `cf65-motion-js`; das CSS spielt dieselben Keyframes.
 *
 * „Bewegung reduzieren“ schaltet das CSS ab; das Skript setzt dann nur die
 * Klassen (keine Wirkung).
 */

export const ENTRANCE = 'cf65-motion-in';
export const ENTRANCE_DONE = 'is-cf65-in';
export const SCROLL = 'cf65-motion-scroll';
export const SCROLL_JS = 'cf65-motion-js';

/**
 * Fortschritt eines Elements auf seinem Weg durch das Fenster (wie die
 * Scroll-Timeline `view()` mit Bereich `cover`): 0 = Oberkante erreicht den
 * unteren Fensterrand, 1 = Unterkante verlässt den oberen Rand.
 *
 * @param {{top: number, height: number}} rect     Rechteck des Elements.
 * @param {number}                        viewport Fensterhöhe.
 * @return {number} Fortschritt 0–1.
 */
export function viewProgress( rect, viewport ) {
	const distance = viewport + rect.height;
	if ( ! ( distance > 0 ) ) {
		return 0;
	}
	return Math.min( 1, Math.max( 0, ( viewport - rect.top ) / distance ) );
}

/**
 * Einblenden: beobachtet die Elemente und markiert sie beim Sichtbarwerden.
 *
 * @param {Element[]} elements Elemente mit `.cf65-motion-in`.
 * @param {Window}    win      Fenster.
 * @return {() => void} Aufräumen.
 */
export function startEntrance( elements, win = window ) {
	if ( ! elements.length ) {
		return () => {};
	}
	if ( ! ( 'IntersectionObserver' in win ) ) {
		elements.forEach( ( element ) =>
			element.classList.add( ENTRANCE_DONE )
		);
		return () => {};
	}
	const observer = new win.IntersectionObserver(
		( entries ) => {
			for ( const entry of entries ) {
				if ( entry.isIntersecting ) {
					entry.target.classList.add( ENTRANCE_DONE );
					observer.unobserve( entry.target );
				}
			}
		},
		// Etwas oberhalb des unteren Rands starten, damit man es sieht.
		{ rootMargin: '0px 0px -8% 0px', threshold: 0 }
	);
	elements.forEach( ( element ) => observer.observe( element ) );
	return () => observer.disconnect();
}

/**
 * Scrollen ohne Scroll-Timeline: Fortschritt per Skript.
 *
 * @param {Element[]} elements Elemente mit `.cf65-motion-scroll`.
 * @param {Window}    win      Fenster.
 * @return {() => void} Aufräumen.
 */
export function startScrollFallback( elements, win = window ) {
	if (
		! elements.length ||
		win.CSS?.supports?.( 'animation-timeline: view()' )
	) {
		return () => {};
	}
	const visible = new Set( elements );
	let frame = 0;

	const update = () => {
		frame = 0;
		const viewport = win.innerHeight;
		for ( const element of visible ) {
			const progress = viewProgress(
				element.getBoundingClientRect(),
				viewport
			);
			// Knapp unter 1: Bei genau -1s wäre die Animation zu Ende.
			element.style.setProperty(
				'--cf65-p',
				String( Math.min( progress, 0.9999 ) )
			);
		}
	};
	const schedule = () => {
		if ( ! frame ) {
			frame = win.requestAnimationFrame( update );
		}
	};

	elements.forEach( ( element ) => element.classList.add( SCROLL_JS ) );
	update();

	let observer = null;
	if ( 'IntersectionObserver' in win ) {
		visible.clear();
		observer = new win.IntersectionObserver( ( entries ) => {
			for ( const entry of entries ) {
				if ( entry.isIntersecting ) {
					visible.add( entry.target );
				} else {
					visible.delete( entry.target );
				}
			}
			schedule();
		} );
		elements.forEach( ( element ) => observer.observe( element ) );
	}

	win.addEventListener( 'scroll', schedule, { passive: true } );
	win.addEventListener( 'resize', schedule );
	return () => {
		observer?.disconnect();
		win.removeEventListener( 'scroll', schedule );
		win.removeEventListener( 'resize', schedule );
		if ( frame ) {
			win.cancelAnimationFrame( frame );
		}
	};
}

/**
 * Startet beides für ein Dokument.
 *
 * @param {Document} doc Dokument.
 */
export function startMotion( doc = document ) {
	const win = doc.defaultView ?? window;
	const mark = win.performance?.mark?.bind( win.performance );
	mark?.( 'cf65-motion-start' );
	startEntrance( [ ...doc.getElementsByClassName( ENTRANCE ) ], win );
	startScrollFallback( [ ...doc.getElementsByClassName( SCROLL ) ], win );
	mark?.( 'cf65-motion-end' );
	win.performance?.measure?.(
		'cf65-motion',
		'cf65-motion-start',
		'cf65-motion-end'
	);
}
