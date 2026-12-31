/**
 * Auswahl mit einem Wert pro Gerät: Icon-Knöpfe, wenn alle Optionen ein Icon
 * haben, sonst eine Liste (ResponsiveControl + ChoiceControl).
 */
import ChoiceControl from './choice-control';
import ResponsiveControl from './responsive-control';

/**
 * @param {Object}                                                props
 * @param {Object}                                                props.attributes    Block-Attribute.
 * @param {(next: Object) => void}                                props.setAttributes Setter.
 * @param {string}                                                props.attribute     Attributname (Objekt pro Gerät).
 * @param {string}                                                props.label         Beschriftung.
 * @param {Array<{label: string, value: string, icon?: Element}>} props.options       Optionen; '' = Standard.
 * @return {Element} Control.
 */
export default function ResponsiveSelect( {
	attributes,
	setAttributes,
	attribute,
	label,
	options,
} ) {
	return (
		<ResponsiveControl
			label={ label }
			value={ attributes[ attribute ] }
			onChange={ ( next ) => setAttributes( { [ attribute ]: next } ) }
		>
			{ ( value, onChange ) => (
				<ChoiceControl
					label={ label }
					value={ value }
					options={ options }
					onChange={ onChange }
				/>
			) }
		</ResponsiveControl>
	);
}
