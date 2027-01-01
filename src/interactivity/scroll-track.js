/**
 * Reine Hilfen für waagrecht scrollende Bereiche (Carousel, Horizontal
 * Scroller). Rechnen mit Rechtecken (`getBoundingClientRect()`), damit sie
 * ohne DOM testbar sind und in beiden Schreibrichtungen stimmen.
 */

/**
 * Index des Elements, dessen Mitte der Mitte des Bereichs am nächsten liegt.
 *
 * @param {{left: number, right: number}}        track Rechteck des Bereichs.
 * @param {Array<{left: number, right: number}>} items Rechtecke der Elemente.
 * @return {number} Index (0 bei leerer Liste).
 */
export function nearestIndex( track, items ) {
	const center = ( track.left + track.right ) / 2;
	let best = 0;
	let distance = Infinity;
	items.forEach( ( item, index ) => {
		const next = Math.abs( ( item.left + item.right ) / 2 - center );
		if ( next < distance - 0.5 ) {
			best = index;
			distance = next;
		}
	} );
	return best;
}

/**
 * Waagrechter Scroll-Abstand, der ein Element an den Anfang des Bereichs
 * bringt (links bzw. bei RTL rechts).
 *
 * @param {{left: number, right: number}} track Rechteck des Bereichs.
 * @param {{left: number, right: number}} item  Rechteck des Elements.
 * @param {boolean}                       rtl   Schreibrichtung rechts nach links.
 * @return {number} Wert für `scrollBy( { left } )`.
 */
export function offsetTo( track, item, rtl = false ) {
	return rtl ? item.right - track.right : item.left - track.left;
}

/**
 * Kürzester waagrechter Scroll-Abstand bis zum nächsten Rastpunkt.
 *
 * @param {{left: number, right: number}}        track             Rechteck des Bereichs.
 * @param {Array<{left: number, right: number}>} items             Rechtecke der Elemente.
 * @param {Object}                               options           Angaben zum Einrasten.
 * @param {string}                               [options.align]   `start`, `center` oder sonst kein Einrasten.
 * @param {boolean}                              [options.rtl]     Schreibrichtung rechts nach links.
 * @param {number}                               [options.padding] Einzug am Anfang des Bereichs (px).
 * @return {number} Wert für `scrollBy( { left } )`, 0 ohne Rastpunkt.
 */
export function snapDelta( track, items, options ) {
	const { align, rtl = false, padding = 0 } = options;
	if ( align !== 'start' && align !== 'center' ) {
		return 0;
	}
	const area = {
		left: track.left + ( rtl ? 0 : padding ),
		right: track.right - ( rtl ? padding : 0 ),
	};
	const deltas = items.map( ( item ) =>
		align === 'start'
			? offsetTo( area, item, rtl )
			: ( item.left + item.right - area.left - area.right ) / 2
	);
	return deltas.reduce(
		( best, delta ) =>
			Math.abs( delta ) < Math.abs( best ) ? delta : best,
		deltas[ 0 ] ?? 0
	);
}

/**
 * Um wie viele Elemente ein Ziehen weiterblättert: Ab 15 % eines Elements
 * zählt es ganz.
 *
 * @param {number} travel Strecke vorwärts (px), rückwärts negativ.
 * @param {number} size   Breite eines Elements samt Abstand (px).
 * @return {number} Anzahl Elemente, rückwärts negativ.
 */
export function dragSteps( travel, size ) {
	if ( ! ( size > 0 ) ) {
		return 0;
	}
	const exact = travel / size;
	const whole = Math.trunc( exact );
	return (
		whole + ( Math.abs( exact - whole ) > 0.15 ? Math.sign( exact ) : 0 )
	);
}

/**
 * Steht der Bereich am Anfang bzw. am Ende? (`scrollLeft` ist bei RTL
 * negativ.)
 *
 * @param {number} scrollLeft  `scrollLeft`.
 * @param {number} scrollWidth `scrollWidth`.
 * @param {number} clientWidth `clientWidth`.
 * @return {{start: boolean, end: boolean}} Ränder.
 */
export function scrollEdges( scrollLeft, scrollWidth, clientWidth ) {
	const position = Math.abs( scrollLeft );
	const max = Math.max( 0, scrollWidth - clientWidth );
	return { start: position <= 1, end: position >= max - 1 };
}

/**
 * Scroll-Verhalten: sanft, ausser bei „Bewegung reduzieren“.
 *
 * @return {'auto'|'smooth'} Wert für `behavior`.
 */
export function scrollBehavior() {
	return window.matchMedia?.( '(prefers-reduced-motion: reduce)' ).matches
		? 'auto'
		: 'smooth';
}

/**
 * @param {Element} element Element.
 * @return {boolean} true bei Schreibrichtung rechts nach links.
 */
export function isRtl( element ) {
	return window.getComputedStyle( element ).direction === 'rtl';
}
