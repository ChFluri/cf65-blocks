/**
 * Responsive Längeneingabe für ein Objekt-Attribut `{ desktop, tablet, mobile }`.
 */
import LengthControl from './length-control';
import ResponsiveControl from './responsive-control';

/** Masse von Flächen: Der Regler reicht weiter als bei Abständen. */
const LARGE =
	/^(?:width|styleMaxWidth|height|minHeight|imageWidth|imageHeight|contentWidth|itemWidth|collapsedHeight)$/;

/**
 * @param {Object}                  props
 * @param {string}                  props.label         Beschriftung.
 * @param {string}                  props.attribute     Attributname.
 * @param {Object}                  props.attributes    Block-Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @param {boolean}                 [props.negative]    Regler auch für negative Werte.
 * @return {Element} Control.
 */
export default function ResponsiveLength( {
	label,
	attribute,
	attributes,
	setAttributes,
	negative,
} ) {
	return (
		<ResponsiveControl
			label={ label }
			value={ attributes[ attribute ] }
			onChange={ ( next ) => setAttributes( { [ attribute ]: next } ) }
		>
			{ ( value, onChange, inherited ) => (
				<LengthControl
					label={ label }
					value={ value }
					onChange={ onChange }
					inherited={ inherited }
					maxPx={ LARGE.test( attribute ) ? 1200 : undefined }
					negative={ negative }
				/>
			) }
		</ResponsiveControl>
	);
}
