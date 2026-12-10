/**
 * Frontend (Interactivity API, nur geladen, wenn der Block auf der Seite
 * ist). Kontext vom Server (ExpandRenderer): `{ expanded, short }`.
 */
// Script-Modul von WordPress (extern, nicht gebündelt; siehe view.asset.php).
// eslint-disable-next-line import/no-extraneous-dependencies
import { getContext, getElement, store } from '@wordpress/interactivity';

store( 'cf65/expand', {
	actions: {
		toggle() {
			const context = getContext();
			context.expanded = ! context.expanded;
			if ( ! context.expanded ) {
				// Nach dem Zuklappen den Anfang wieder ins Bild holen.
				const root = getElement().ref.closest( '.cf65-expand' );
				if ( root && root.getBoundingClientRect().top < 0 ) {
					root.scrollIntoView( { block: 'start' } );
				}
			}
		},
		/**
		 * Fokus (Tab-Taste) auf einem Element im abgeschnittenen Teil:
		 * aufklappen, damit es sichtbar ist.
		 *
		 * @param {FocusEvent} event Ereignis.
		 */
		expand( event ) {
			const context = getContext();
			const content = getElement().ref;
			if (
				context.expanded ||
				! ( event.target instanceof window.Element )
			) {
				return;
			}
			// Der Browser scrollt den gekürzten Bereich (overflow: hidden) je
			// nach Timing schon vor dem Ereignis zum fokussierten Element –
			// dann liegt es scheinbar im sichtbaren Teil, der Bereich ist aber
			// verschoben.
			if (
				content.scrollTop > 0 ||
				event.target.getBoundingClientRect().bottom >
					content.getBoundingClientRect().bottom
			) {
				context.expanded = true;
				content.scrollTop = 0;
			}
		},
	},
	callbacks: {
		/** Inhalt kürzer als die Höhe → kein Button (`is-short`). */
		measure() {
			const content = getElement().ref.querySelector(
				':scope > .cf65-expand__content'
			);
			if ( ! content ) {
				return undefined;
			}
			// Kontext hier holen: `check` läuft später ausserhalb der Direktive.
			const context = getContext();
			const check = () => {
				if ( ! context.expanded ) {
					context.short =
						content.scrollHeight <= content.clientHeight + 1;
				}
			};
			check();
			if ( ! ( 'ResizeObserver' in window ) ) {
				return undefined;
			}
			// Breite des Bereichs und Höhe der Blöcke darin (z. B. Bilder).
			const observer = new window.ResizeObserver( check );
			observer.observe( content );
			for ( const child of content.children ) {
				observer.observe( child );
			}
			return () => observer.disconnect();
		},
	},
} );
