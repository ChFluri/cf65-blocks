/**
 * Rahmen um das Bild (Zuschnitt, Zoom, Farbschicht usw.). Gespeichert wird er
 * nicht: Im Frontend setzt ihn includes/Blocks/ImageRenderer.php.
 */
import metadata from './block.json';

export const FRAME_CLASS = 'cf65-image__frame';

/**
 * Spiegel von ImageRenderer::needs_frame().
 *
 * @param {Object} attributes Block-Attribute.
 * @return {boolean} true, wenn eine Einstellung den Rahmen braucht.
 */
export function needsFrame( attributes ) {
	return metadata.supports.cf65.frame.some( ( name ) => {
		const value = attributes[ name ];
		return typeof value === 'object' && value !== null
			? Object.keys( value ).length > 0
			: ( value ?? '' ) !== '';
	} );
}
