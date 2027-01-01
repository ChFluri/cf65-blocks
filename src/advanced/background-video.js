/**
 * Hintergrundvideo: Prüfung (Spiegel von includes/Advanced/BackgroundVideo.php)
 * und Steuerung im Frontend.
 */
import { sanitizeImage } from '../security/sanitize';

export const ATTRIBUTE = 'cf65BackgroundVideo';

/** Klasse des Blocks. */
export const CLASS_NAME = 'cf65-has-bg-video';

const FILE = /^[^?#]+\.(?:mp4|m4v|webm|ogv|mov)(?:[?#].*)?$/i;

/**
 * @param {unknown} value Rohwert des Attributs.
 * @return {{url: string, id?: number, hideMobile?: true}|null} Video oder null.
 */
export function sanitizeBackgroundVideo( value ) {
	const video = sanitizeImage( value );
	if ( ! video || ! FILE.test( video.url ) ) {
		return null;
	}
	return value.hideMobile === true ? { ...video, hideMobile: true } : video;
}
