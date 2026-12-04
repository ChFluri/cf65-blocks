/**
 * Frontend (Interactivity API, nur geladen, wenn Tabs auf der Seite sind).
 *
 * Markup und Startzustand liefert der Server (TabsRenderer): der Wrapper
 * hat den Kontext `{ active, vertical }`, Reiter und Panels je `{ tab }`
 * (= ID des Panels). Ohne JavaScript bleiben alle Abschnitte sichtbar
 * (CSS `@media (scripting: none)`).
 */
// Script-Modul von WordPress (extern, nicht gebündelt; siehe view.asset.php).
// eslint-disable-next-line import/no-extraneous-dependencies
import { getContext, getElement, store } from '@wordpress/interactivity';

import { nextIndex } from './keys';

/**
 * Panels dieser Tabs (ohne die verschachtelter Tabs).
 *
 * @param {Element} root Wrapper.
 * @return {Element[]} Panels.
 */
const panelsOf = ( root ) =>
	Array.from( root.querySelectorAll( ':scope > [role="tabpanel"]' ) );

const { state } = store( 'cf65/tabs', {
	state: {
		get isActive() {
			const context = getContext();
			return context.active === context.tab;
		},
		get tabIndex() {
			return state.isActive ? 0 : -1;
		},
	},
	actions: {
		select() {
			const context = getContext();
			context.active = context.tab;
		},
		onKeydown( event ) {
			const context = getContext();
			const { ref } = getElement();
			const tabs = Array.from(
				ref.parentElement.querySelectorAll( ':scope > [role="tab"]' )
			);
			const index = nextIndex(
				event.key,
				tabs.indexOf( ref ),
				tabs.length,
				!! context.vertical
			);
			if ( index === null ) {
				return;
			}
			event.preventDefault();
			const target = tabs[ index ];
			context.active = target.getAttribute( 'aria-controls' );
			target.focus();
		},
	},
	callbacks: {
		/** Öffnet den Tab, der das Ziel des URL-Ankers enthält. */
		fromHash() {
			const id = decodeURIComponent( window.location.hash.slice( 1 ) );
			const target = id ? document.getElementById( id ) : null;
			const { ref } = getElement();
			if ( ! target || ! ref.contains( target ) ) {
				return;
			}
			const panel = panelsOf( ref ).find( ( item ) =>
				item.contains( target )
			);
			if ( ! panel ) {
				return;
			}
			getContext().active = panel.id;
			window.requestAnimationFrame( () => target.scrollIntoView() );
		},
	},
} );
