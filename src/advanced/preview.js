/**
 * Editor-Vorschau der Motion Effects: Das Panel startet sie, der Block
 * (Filter `editor.BlockListBlock`) zeigt sie. Beide laufen im selben
 * Skript, daher genügt eine kleine Abo-Liste pro Block.
 */
import { useEffect, useState } from '@wordpress/element';

/** clientId → Set von Abonnenten. */
const listeners = new Map();

/**
 * Startet die Vorschau eines Blocks.
 *
 * @param {string} clientId Block.
 * @param {number} duration Dauer in ms.
 */
export function playPreview( clientId, duration ) {
	for ( const listener of listeners.get( clientId ) ?? [] ) {
		listener( duration );
	}
}

/**
 * @param {string}                     clientId Block.
 * @param {(duration: number) => void} listener Abonnent.
 * @return {() => void} Abmelden.
 */
export function subscribePreview( clientId, listener ) {
	if ( ! listeners.has( clientId ) ) {
		listeners.set( clientId, new Set() );
	}
	listeners.get( clientId ).add( listener );
	return () => {
		const set = listeners.get( clientId );
		set?.delete( listener );
		if ( set && ! set.size ) {
			listeners.delete( clientId );
		}
	};
}

/**
 * Hook: läuft gerade eine Vorschau?
 *
 * @param {string} clientId Block.
 * @return {boolean} Vorschau aktiv.
 */
export function usePreview( clientId ) {
	const [ playing, setPlaying ] = useState( false );
	useEffect( () => {
		let timer = 0;
		let frame = 0;
		const unsubscribe = subscribePreview( clientId, ( duration ) => {
			window.clearTimeout( timer );
			window.cancelAnimationFrame( frame );
			// Erst entfernen, dann neu setzen: startet die Animation neu.
			setPlaying( false );
			frame = window.requestAnimationFrame( () => {
				setPlaying( true );
				timer = window.setTimeout(
					() => setPlaying( false ),
					duration
				);
			} );
		} );
		return () => {
			unsubscribe();
			window.clearTimeout( timer );
			window.cancelAnimationFrame( frame );
		};
	}, [ clientId ] );
	return playing;
}
