/**
 * Länge pro Gerät für ein Attribut, das früher nur einen Wert hatte.
 *
 * Der alte Wert (Text) erscheint als Desktop-Wert; beim Ändern zieht er in
 * das neue Attribut (Objekt) um. Ungeänderte Blöcke bleiben, wie sie sind.
 */
import ResponsiveLength from './responsive-length';

/**
 * @param {Object}                  props
 * @param {string}                  props.label         Beschriftung.
 * @param {string}                  props.attribute     Neues Attribut (Objekt pro Gerät).
 * @param {string}                  props.legacy        Altes Attribut (Text).
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Control.
 */
export default function UpgradedLength( {
	label,
	attribute,
	legacy,
	attributes,
	setAttributes,
} ) {
	const old = attributes[ legacy ];
	const value = attributes[ attribute ];
	return (
		<ResponsiveLength
			label={ label }
			attribute={ attribute }
			attributes={ {
				[ attribute ]: old ? { desktop: old, ...value } : value,
			} }
			setAttributes={ ( next ) =>
				setAttributes( { ...next, [ legacy ]: undefined } )
			}
		/>
	);
}
