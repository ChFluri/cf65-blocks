/**
 * Frontend (Interactivity API, nur geladen, wenn der Block auf der Seite
 * ist). Kontext vom Server (CountdownRenderer):
 * `{ target, remaining, units, expired }`, je Einheit `{ unit }`;
 * Bezeichnungen in `state.labels`.
 */
// Script-Modul von WordPress (extern, nicht gebündelt; siehe view.asset.php).
// eslint-disable-next-line import/no-extraneous-dependencies
import { getContext, store } from '@wordpress/interactivity';

import { pad, remainingSeconds, split } from './time';

const value = ( context ) =>
	split( context.remaining, context.units )[ context.unit ] ?? 0;

const { state } = store( 'cf65/countdown', {
	state: {
		get number() {
			const context = getContext();
			return pad( context.unit, value( context ) );
		},
		get label() {
			const context = getContext();
			const [ one, many ] = state.labels?.[ context.unit ] ?? [ '', '' ];
			return value( context ) === 1 ? one : many;
		},
	},
	callbacks: {
		start() {
			// Kontext hier holen: `tick` läuft später ausserhalb der Direktive.
			const context = getContext();
			let timer;
			const tick = () => {
				context.remaining = remainingSeconds(
					context.target,
					Date.now()
				);
				context.expired = context.remaining === 0;
				if ( context.expired ) {
					return;
				}
				// Auf den Sekundenwechsel ausrichten.
				timer = window.setTimeout(
					tick,
					( context.target - Date.now() ) % 1000 || 1000
				);
			};
			tick();
			return () => window.clearTimeout( timer );
		},
	},
} );
