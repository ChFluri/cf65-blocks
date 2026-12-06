/**
 * Frontend-Skript der Motion Effects (build/advanced/motion.js, `defer`).
 * Nur geladen, wenn ein Block auf der Seite Motion nutzt.
 */
import { startMotion } from './frontend';

if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', () => startMotion() );
} else {
	startMotion();
}
