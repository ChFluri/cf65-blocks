/**
 * Link im gespeicherten Markup von Bild, Icon und Spalte (Attribute
 * `linkUrl`, `linkNewTab`, Bindung `dynamic.linkUrl`).
 */
import { sanitizeUrl } from '../security/sanitize';

/**
 * Attribute des `<a>`. Mit Bindung auch ohne Adresse: Das Ziel setzt der
 * Server ein (includes/Dynamic/DynamicRenderer).
 *
 * @param {Object} attributes Block-Attribute.
 * @return {{href: string|undefined, target: string|undefined, rel: string|undefined}|null} null = kein Link.
 */
export function linkProps( attributes ) {
	const href = sanitizeUrl( attributes.linkUrl ) ?? undefined;
	const binding = attributes.dynamic?.linkUrl;
	if ( ! href && ! ( binding && typeof binding === 'object' ) ) {
		return null;
	}
	const newTab = Boolean( href && attributes.linkNewTab );
	return {
		href,
		target: newTab ? '_blank' : undefined,
		rel: newTab ? 'noopener' : undefined,
	};
}
