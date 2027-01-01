/**
 * Link über eine ganze Box (Call to Action, Icon-Box usw.): ein leeres `<a>`
 * als erstes Kind, das die Fläche bedeckt (Stile: `block-link( ".cf65-box" )`
 * in src/styles/_block-link.scss). Ohne Link bleibt das Markup unverändert.
 */
import { linkProps } from './link';

/**
 * @param {string} className  Klassen des Blocks.
 * @param {Object} attributes Attribute.
 * @return {string} Klassen, mit Link ergänzt.
 */
export const boxClassName = ( className, attributes ) =>
	linkProps( attributes ) ? `${ className } cf65-box--linked` : className;

/**
 * @param {Object} props
 * @param {Object} props.attributes Attribute.
 * @return {Element|null} Link.
 */
export function BoxLink( { attributes } ) {
	const link = linkProps( attributes );
	const { linkLabel } = attributes;
	const label = typeof linkLabel === 'string' ? linkLabel.trim() : '';
	return link ? (
		<a
			className="cf65-box__link"
			{ ...link }
			aria-label={ label || undefined }
		/>
	) : null;
}
