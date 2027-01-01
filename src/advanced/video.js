/**
 * Frontend-Skript der Hintergrundvideos (build/advanced/video.js, `defer`).
 * Nur geladen, wenn ein Block auf der Seite eines hat.
 */
import { startVideos } from './play-video';

if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', () => startVideos() );
} else {
	startVideos();
}
