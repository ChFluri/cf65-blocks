/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): `<div>` mit einem
 * Link auf das Video; darin das Vorschaubild (optional, dekorativ) und der
 * Play-Button. Der Link trägt die Beschriftung (`aria-label`). Ohne Plugin
 * oder JavaScript öffnet er das Video beim Anbieter bzw. die Datei. Popup
 * und Player ergänzt der Server zur Laufzeit (VideoPopupRenderer).
 * Änderungen erfordern eine neue Fixture unter
 * tests/fixtures/blocks/video-popup/ und eine `deprecated`-Definition.
 */
import { useBlockProps } from '@wordpress/block-editor';

import { blockClassName } from '../../extensions/unique-id';
import { IMAGE_SCHEMES, sanitizeUrl } from '../../security/sanitize';
import { positiveInt } from '../image/save';

export const LINK_CLASS = 'cf65-video-popup__link';
export const PLAY_CLASS = 'cf65-video-popup__play';
export const DEFAULT_LABEL = 'Video abspielen';

/** Play-Dreieck (dekorativ). */
export function PlayIcon() {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
			<path d="M8 5.5v13l10.5-6.5z" />
		</svg>
	);
}

/**
 * Beschriftung des Links (reiner Text, Standard falls leer).
 *
 * @param {unknown} label Attribut `label`.
 * @return {string} Text.
 */
export function linkLabel( label ) {
	const text = typeof label === 'string' ? label.trim() : '';
	return text || DEFAULT_LABEL;
}

export default function save( { attributes } ) {
	const { uniqueId, videoUrl, imageId, imageUrl, width, height } = attributes;
	const href = sanitizeUrl( videoUrl, IMAGE_SCHEMES );
	if ( ! href ) {
		return null;
	}
	const src = sanitizeUrl( imageUrl, IMAGE_SCHEMES );
	const mediaId = positiveInt( imageId );

	return (
		<div
			{ ...useBlockProps.save( {
				className: blockClassName( 'video-popup', uniqueId ),
			} ) }
		>
			<a
				className={ LINK_CLASS }
				href={ href }
				aria-label={ linkLabel( attributes.label ) }
			>
				{ src && (
					<img
						src={ src }
						alt=""
						className={
							mediaId ? `wp-image-${ mediaId }` : undefined
						}
						width={ positiveInt( width ) }
						height={ positiveInt( height ) }
					/>
				) }
				<span className={ PLAY_CLASS }>
					<PlayIcon />
				</span>
			</a>
		</div>
	);
}
