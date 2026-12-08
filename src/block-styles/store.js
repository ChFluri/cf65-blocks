/**
 * Datenspeicher der Block-Stile. Ein Store von `wp.data`, weil jeder Block
 * ein eigenes Skript ist: Modulvariablen wären nicht gemeinsam.
 */
import { createReduxStore, register } from '@wordpress/data';

import { STORE } from './attributes';

/**
 * Registriert den Store mit den Stilen der Seite.
 *
 * @param {Array} styles Stile.
 */
export function registerStore( styles ) {
	register(
		createReduxStore( STORE, {
			reducer( state = styles, action ) {
				if ( action.type === 'PUT' ) {
					const exists = state.some(
						( { id } ) => id === action.style.id
					);
					return exists
						? state.map( ( style ) =>
								style.id === action.style.id
									? action.style
									: style
							)
						: [ ...state, action.style ];
				}
				if ( action.type === 'REMOVE' ) {
					return state.filter( ( { id } ) => id !== action.id );
				}
				return state;
			},
			actions: {
				put: ( style ) => ( { type: 'PUT', style } ),
				remove: ( id ) => ( { type: 'REMOVE', id } ),
			},
			selectors: {
				getStyles: ( state ) => state,
				getStyle: ( state, id ) =>
					state.find( ( style ) => style.id === id ),
			},
		} )
	);
}
