/**
 * Rahmenstil als Icon-Knöpfe.
 */
import { __ } from '@wordpress/i18n';

import ChoiceControl from './choice-control';
import { lineIcons } from './control-icons';

const OPTIONS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{ label: __( 'Keiner', 'cf65-blocks' ), value: 'none' },
	{ label: __( 'Durchgezogen', 'cf65-blocks' ), value: 'solid' },
	{ label: __( 'Gestrichelt', 'cf65-blocks' ), value: 'dashed' },
	{ label: __( 'Gepunktet', 'cf65-blocks' ), value: 'dotted' },
	{ label: __( 'Doppelt', 'cf65-blocks' ), value: 'double' },
].map( ( option ) => ( { ...option, icon: lineIcons[ option.value ] } ) );

/**
 * @param {Object}                           props
 * @param {string|undefined}                 props.value    Rahmenstil.
 * @param {(next: string|undefined) => void} props.onChange Setter.
 * @return {Element} Control.
 */
export default function BorderStyleControl( { value, onChange } ) {
	return (
		<ChoiceControl
			label={ __( 'Rahmen', 'cf65-blocks' ) }
			value={ value }
			options={ OPTIONS }
			onChange={ onChange }
		/>
	);
}
