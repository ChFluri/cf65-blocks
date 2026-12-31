/**
 * Responsive-Wrapper: ein Wert pro Gerät (desktop/tablet/mobile).
 */
import { LARGER, withDeviceValue } from './cascade';
import { ControlHeader, LabelShown } from './control-header';
import DeviceSwitch, { useDevice } from './device-switch';

/**
 * @param {Object}                                                                                                props
 * @param {string}                                                                                                props.label    Beschriftung.
 * @param {Object|undefined}                                                                                      props.value    Werte pro Gerät, z. B. `{ desktop: '32px' }`.
 * @param {(next: Object|undefined) => void}                                                                      props.onChange Erhält das neue Objekt.
 * @param {(value: string|undefined, set: (v: string|undefined) => void, inherited: string|undefined) => Element} props.children Render-Funktion für den Wert des aktiven Geräts; `inherited` ist der Wert des nächstgrösseren.
 * @return {Element} Control.
 */
export default function ResponsiveControl( {
	label,
	value,
	onChange,
	children,
} ) {
	const device = useDevice();
	const values = value && typeof value === 'object' ? value : {};
	const source = LARGER[ device ].find( ( key ) => values[ key ] );

	return (
		<div
			role="group"
			aria-label={ label }
			className="cf65-responsive-control cf65-control"
		>
			<ControlHeader label={ label }>
				<DeviceSwitch
					device={ device }
					has={ ( key ) => values[ key ] !== undefined }
				/>
			</ControlHeader>
			<LabelShown.Provider value={ true }>
				{ children(
					values[ device ],
					( next ) =>
						onChange( withDeviceValue( values, device, next ) ),
					values[ source ]
				) }
			</LabelShown.Provider>
		</div>
	);
}
