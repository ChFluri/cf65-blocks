/**
 * Responsive-Wrapper: ein Wert pro Gerät (desktop/tablet/mobile).
 *
 * Gekoppelt an die Geräte-Vorschau des Editors – Umschalten hier schaltet
 * die Vorschau um und umgekehrt. Da die Vorschau den Editor-Iframe
 * verkleinert, greifen dieselben Media Queries wie im Frontend.
 */
import { Button } from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import { store as editorStore } from '@wordpress/editor';
import { __ } from '@wordpress/i18n';

import { ControlHeader, LabelShown } from './control-header';
import { deviceIcons } from './control-icons';

export const DEVICE_KEYS = {
	Desktop: 'desktop',
	Tablet: 'tablet',
	Mobile: 'mobile',
};

const DEVICE_LABELS = {
	Desktop: __( 'Desktop', 'cf65-blocks' ),
	Tablet: __( 'Tablet', 'cf65-blocks' ),
	Mobile: __( 'Mobil', 'cf65-blocks' ),
};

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
	const deviceType = useSelect(
		( select ) => select( editorStore )?.getDeviceType?.() ?? 'Desktop',
		[]
	);
	const { setDeviceType } = useDispatch( editorStore );
	const device = DEVICE_KEYS[ deviceType ] ?? 'desktop';
	const values = value && typeof value === 'object' ? value : {};

	const setDeviceValue = ( next ) => {
		const updated = { ...values };
		if ( next === undefined || next === '' ) {
			delete updated[ device ];
		} else {
			updated[ device ] = next;
		}
		onChange( Object.keys( updated ).length ? updated : undefined );
	};

	const hasOtherValue = [ 'tablet', 'mobile' ].some(
		( key ) => values[ key ] !== undefined
	);
	const inherited = {
		tablet: values.desktop,
		mobile: values.tablet ?? values.desktop,
	}[ device ];

	return (
		<div
			role="group"
			aria-label={ label }
			className="cf65-responsive-control cf65-control"
		>
			<ControlHeader label={ label }>
				<div
					role="group"
					className={ `cf65-devices${
						hasOtherValue ? ' has-value' : ''
					}` }
					aria-label={ __( 'Gerät', 'cf65-blocks' ) }
				>
					{ Object.entries( DEVICE_KEYS ).map( ( [ type, key ] ) => (
						<Button
							key={ type }
							className={ `cf65-control__tool${
								key !== 'desktop' && values[ key ] !== undefined
									? ' has-value'
									: ''
							}` }
							size="small"
							icon={ deviceIcons[ type ] }
							label={ DEVICE_LABELS[ type ] }
							isPressed={ key === device }
							onClick={ () => setDeviceType?.( type ) }
						/>
					) ) }
				</div>
			</ControlHeader>
			<LabelShown.Provider value={ true }>
				{ children( values[ device ], setDeviceValue, inherited ) }
			</LabelShown.Provider>
		</div>
	);
}
