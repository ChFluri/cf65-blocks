/**
 * Regler für eine Zahl ohne Einheit, ein Wert pro Gerät.
 */
import { LARGER, withDeviceValue } from './cascade';
import DeviceSwitch, { useDevice } from './device-switch';
import NumberSlider from './number-slider';

/**
 * @param {Object}                  props
 * @param {string}                  props.label         Beschriftung.
 * @param {string}                  props.attribute     Attributname.
 * @param {Object}                  props.attributes    Block-Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @param {number}                  props.fallback      Wert, bei dem der Regler ohne Angabe steht.
 * @param {number}                  props.min           Kleinster Wert.
 * @param {number}                  props.max           Grösster Wert.
 * @param {number}                  props.step          Schritt.
 * @return {Element} Control.
 */
export default function ResponsiveNumber( {
	attribute,
	attributes,
	setAttributes,
	fallback,
	...props
} ) {
	const device = useDevice();
	const values = attributes[ attribute ] ?? {};
	const source = LARGER[ device ].find( ( key ) => values[ key ] );
	return (
		<NumberSlider
			{ ...props }
			value={ values[ device ] }
			fallback={ Number( values[ source ] ?? fallback ) }
			onChange={ ( next ) =>
				setAttributes( {
					[ attribute ]: withDeviceValue( values, device, next ),
				} )
			}
			tools={
				<DeviceSwitch
					device={ device }
					has={ ( key ) => values[ key ] !== undefined }
				/>
			}
		/>
	);
}
