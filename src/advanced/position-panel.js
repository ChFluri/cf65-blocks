/**
 * Panel „Position“ (Tab „Erweitert“): Position, Versatz, Ebene, Überlauf.
 */
import { PanelBody, TextControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import ChoiceControl from '../components/choice-control';
import ResponsiveControl from '../components/responsive-control';
import ResponsiveSelect from '../components/responsive-select';
import { sideList } from '../components/side-list';
import SidesControl from '../components/sides-control';

const POSITIONS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{ label: __( 'Normal (statisch)', 'cf65-blocks' ), value: 'static' },
	{ label: __( 'Relativ (verschieben)', 'cf65-blocks' ), value: 'relative' },
	{
		label: __( 'Absolut (im umgebenden Block)', 'cf65-blocks' ),
		value: 'absolute',
	},
	{ label: __( 'Haftend (sticky)', 'cf65-blocks' ), value: 'sticky' },
	{ label: __( 'Fest im Fenster', 'cf65-blocks' ), value: 'fixed' },
];

const OVERFLOWS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{ label: __( 'Sichtbar', 'cf65-blocks' ), value: 'visible' },
	{ label: __( 'Abschneiden', 'cf65-blocks' ), value: 'hidden' },
	{ label: __( 'Bei Bedarf scrollen', 'cf65-blocks' ), value: 'auto' },
];

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panel.
 */
export function PositionPanel( { attributes, setAttributes } ) {
	const props = { attributes, setAttributes };
	const label = __( 'Ebene (z-index)', 'cf65-blocks' );
	return (
		<PanelBody
			title={ __( 'Position', 'cf65-blocks' ) }
			initialOpen={ false }
		>
			<ResponsiveSelect
				{ ...props }
				attribute="stylePosition"
				label={ __( 'Position', 'cf65-blocks' ) }
				options={ POSITIONS }
			/>
			<SidesControl
				{ ...props }
				label={ __( 'Versatz', 'cf65-blocks' ) }
				sides={ sideList( 'styleOffset' ) }
				negative
			/>
			<ResponsiveControl
				label={ label }
				value={ attributes.styleZIndex }
				onChange={ ( next ) => setAttributes( { styleZIndex: next } ) }
			>
				{ ( value, onChange, inherited ) => (
					<TextControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ label }
						hideLabelFromVision
						type="number"
						step={ 1 }
						placeholder={ inherited }
						help={ __(
							'Höhere Zahlen liegen weiter vorne.',
							'cf65-blocks'
						) }
						value={ value ?? '' }
						onChange={ onChange }
					/>
				) }
			</ResponsiveControl>
			<ChoiceControl
				label={ __( 'Überlauf', 'cf65-blocks' ) }
				value={ attributes.styleOverflow }
				options={ OVERFLOWS }
				onChange={ ( next ) =>
					setAttributes( { styleOverflow: next } )
				}
			/>
		</PanelBody>
	);
}
