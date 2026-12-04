/**
 * Gemeinsamer Store `cf65/reveal` (Interactivity API) für Count Up,
 * Fortschrittsbalken und -kreis: Beim Sichtbarwerden wird `context.shown`
 * gesetzt (CSS füllt Balken/Kreis) und jede Zahl in `.cf65-count` zählt von
 * `context.from` auf ihren Wert hoch.
 *
 * Direktiven und Kontext `{ shown, from, duration }` ergänzt der Server
 * (RevealRenderer). Ohne JavaScript, ohne IntersectionObserver und bei
 * „Bewegung reduzieren“ steht sofort der Endwert da.
 */
// Script-Modul von WordPress (extern, nicht gebündelt; siehe view.asset.php).
// eslint-disable-next-line import/no-extraneous-dependencies
import { getContext, getElement, store } from '@wordpress/interactivity';

import { formatNumber, parseNumber } from '../blocks/number-box/count';

export const COUNT_CLASS = 'cf65-count';

/**
 * @param {Element} element Element.
 * @return {Text|null} Erster Textknoten mit Ziffer.
 */
function digitNode( element ) {
	const walker = element.ownerDocument.createTreeWalker(
		element,
		window.NodeFilter.SHOW_TEXT
	);
	for ( let node = walker.nextNode(); node; node = walker.nextNode() ) {
		if ( /\d/.test( node.nodeValue ) ) {
			return node;
		}
	}
	return null;
}

/**
 * Zähler für die erste Zahl in einem Element.
 *
 * @param {Element} element Element.
 * @return {{ show: (value: number) => void, run: (from: number, duration: number) => void }|null} Zähler oder null.
 */
export function counter( element ) {
	const node = digitNode( element );
	const parts = node ? parseNumber( node.nodeValue ) : null;
	if ( ! parts ) {
		return null;
	}
	const show = ( value ) => {
		node.nodeValue =
			parts.before + formatNumber( value, parts ) + parts.after;
	};
	return {
		show,
		run( from, duration ) {
			const start = window.performance.now();
			const step = ( now ) => {
				const progress =
					duration > 0
						? Math.min( 1, ( now - start ) / duration )
						: 1;
				// Ease-out: schnell beginnen, sanft enden.
				const eased = 1 - Math.pow( 1 - progress, 3 );
				show( from + ( parts.value - from ) * eased );
				if ( progress < 1 ) {
					window.requestAnimationFrame( step );
				}
			};
			window.requestAnimationFrame( step );
		},
	};
}

store( 'cf65/reveal', {
	callbacks: {
		observe() {
			const context = getContext();
			const reduce = window.matchMedia?.(
				'(prefers-reduced-motion: reduce)'
			)?.matches;
			if ( reduce || ! ( 'IntersectionObserver' in window ) ) {
				context.shown = true;
				return undefined;
			}
			const { ref } = getElement();
			const from = Number( context.from ) || 0;
			const counters = [ ...ref.querySelectorAll( `.${ COUNT_CLASS }` ) ]
				.map( counter )
				.filter( Boolean );
			counters.forEach( ( item ) => item.show( from ) );

			const observer = new window.IntersectionObserver(
				( entries ) => {
					if ( ! entries.some( ( entry ) => entry.isIntersecting ) ) {
						return;
					}
					observer.disconnect();
					context.shown = true;
					const duration = Number( context.duration ) || 0;
					counters.forEach( ( item ) => item.run( from, duration ) );
				},
				{ threshold: 0.25 }
			);
			observer.observe( ref );
			return () => observer.disconnect();
		},
	},
} );
