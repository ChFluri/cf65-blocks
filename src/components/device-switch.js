/**
 * Aktives Gerät und sein Umschalter neben der Beschriftung.
 *
 * Gekoppelt an die Geräte-Vorschau des Editors – Umschalten hier schaltet
 * die Vorschau um und umgekehrt. Da die Vorschau den Editor-Iframe
 * verkleinert, greifen dieselben Media Queries wie im Frontend.
 */
import { Button } from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import { store as editorStore } from '@wordpress/editor';
import { __ } from '@wordpress/i18n';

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

/** @return {'desktop'|'tablet'|'mobile'} Gerät der Vorschau. */
export function useDevice() {
	const type = useSelect(
		( select ) => select( editorStore )?.getDeviceType?.() ?? 'Desktop',
		[]
	);
	return DEVICE_KEYS[ type ] ?? 'desktop';
}

/**
 * @param {Object}                      props
 * @param {string}                      props.device Aktives Gerät.
 * @param {(device: string) => boolean} props.has    Ob für das Gerät ein eigener Wert gesetzt ist.
 * @return {Element} Umschalter.
 */
export default function DeviceSwitch( { device, has } ) {
	const { setDeviceType } = useDispatch( editorStore );
	const marked = ( key ) => key !== 'desktop' && has( key );
	const hasOther = marked( 'tablet' ) || marked( 'mobile' );
	return (
		<div
			role="group"
			className={ `cf65-devices${ hasOther ? ' has-value' : '' }` }
			aria-label={ __( 'Gerät', 'cf65-blocks' ) }
		>
			{ Object.entries( DEVICE_KEYS ).map( ( [ type, key ] ) => (
				<Button
					key={ type }
					className={ `cf65-control__tool${
						marked( key ) ? ' has-value' : ''
					}` }
					size="small"
					icon={ deviceIcons[ type ] }
					label={ DEVICE_LABELS[ type ] }
					isPressed={ key === device }
					onClick={ () => setDeviceType?.( type ) }
				/>
			) ) }
		</div>
	);
}
