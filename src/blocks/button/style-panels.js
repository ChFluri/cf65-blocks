/**
 * Einstellungen des Buttons: Icon, Verlauf, Form, Rahmen und Schatten.
 */
import { PanelBody } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import {
	BorderShadowPanel,
	CornersControl,
	HoverEffectControl,
} from '../../components/box-panels';
import ChoiceControl from '../../components/choice-control';
import { ColorField } from '../../components/color-panel';
import { sideIcons } from '../../components/control-icons';
import LengthControl from '../../components/length-control';
import ResponsiveLength from '../../components/responsive-length';
import { sideList } from '../../components/side-list';
import SidesControl from '../../components/sides-control';
import IconPicker from '../../icons/icon-picker';

const STANDARD = { label: __( 'Standard', 'cf65-blocks' ), value: '' };

const ICON_POSITIONS = [
	STANDARD,
	{
		label: __( 'Vor dem Text', 'cf65-blocks' ),
		value: 'row',
		icon: sideIcons.left,
	},
	{
		label: __( 'Nach dem Text', 'cf65-blocks' ),
		value: 'row-reverse',
		icon: sideIcons.right,
	},
];

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panel „Icon“.
 */
export function IconPanel( { attributes, setAttributes } ) {
	const set = ( attribute ) => ( next ) =>
		setAttributes( { [ attribute ]: next } );
	return (
		<PanelBody title={ __( 'Icon', 'cf65-blocks' ) } initialOpen={ false }>
			<IconPicker
				label={ __( 'Icon', 'cf65-blocks' ) }
				value={ attributes.icon }
				onChange={ set( 'icon' ) }
				allowReset
			/>
			{ attributes.icon && (
				<>
					<ChoiceControl
						label={ __( 'Icon-Position', 'cf65-blocks' ) }
						value={ attributes.iconPosition }
						options={ ICON_POSITIONS }
						onChange={ set( 'iconPosition' ) }
					/>
					<ResponsiveLength
						attributes={ attributes }
						setAttributes={ setAttributes }
						attribute="iconSize"
						label={ __( 'Icon-Grösse', 'cf65-blocks' ) }
					/>
					<LengthControl
						label={ __( 'Abstand zum Text', 'cf65-blocks' ) }
						value={ attributes.iconGap }
						onChange={ set( 'iconGap' ) }
					/>
					<ColorField
						label={ __( 'Icon-Farbe', 'cf65-blocks' ) }
						value={ attributes.iconColor }
						onChange={ set( 'iconColor' ) }
						hover={ {
							value: attributes.iconColorHover,
							onChange: set( 'iconColorHover' ),
						} }
					/>
				</>
			) }
		</PanelBody>
	);
}

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panels „Abstände & Form“ und „Rahmen & Schatten“.
 */
export default function ButtonStylePanels( { attributes, setAttributes } ) {
	const props = { attributes, setAttributes };
	return (
		<>
			<PanelBody title={ __( 'Abstände & Form', 'cf65-blocks' ) }>
				<SidesControl
					{ ...props }
					label={ __( 'Innenabstand', 'cf65-blocks' ) }
					shared={ [
						{
							attribute: 'paddingBlock',
							label: __( 'vertikal', 'cf65-blocks' ),
							icon: sideIcons.block,
						},
						{
							attribute: 'paddingInline',
							label: __( 'horizontal', 'cf65-blocks' ),
							icon: sideIcons.inline,
						},
					] }
					sides={ sideList( 'padding', {
						Top: 'paddingBlock',
						Right: 'paddingInline',
						Bottom: 'paddingBlock',
						Left: 'paddingInline',
					} ) }
				/>
				<CornersControl { ...props } />
				<ResponsiveLength
					{ ...props }
					attribute="width"
					label={ __( 'Breite', 'cf65-blocks' ) }
				/>
				<HoverEffectControl { ...props } />
			</PanelBody>
			<BorderShadowPanel { ...props } />
		</>
	);
}
