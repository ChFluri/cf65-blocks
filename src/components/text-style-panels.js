/**
 * Gemeinsame Inspector-Panels für Textblöcke (Heading, Text, …):
 * responsive Ausrichtung, responsive Schriftgrösse, Text- und Hover-Farbe.
 *
 * Erwartet die Attribute `textAlign`, `fontSize`, `fontWeight`, `textColor`,
 * `textColorHover` (siehe `supports.cf65.styles` im jeweiligen block.json).
 */
import { PanelBody, SelectControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import ColorPanel from './color-panel';
import { textAlignIcons } from './control-icons';
import ResponsiveLength from './responsive-length';
import ResponsiveSelect from './responsive-select';

const ALIGN_OPTIONS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{
		label: __( 'Links', 'cf65-blocks' ),
		value: 'left',
		icon: textAlignIcons.left,
	},
	{
		label: __( 'Zentriert', 'cf65-blocks' ),
		value: 'center',
		icon: textAlignIcons.center,
	},
	{
		label: __( 'Rechts', 'cf65-blocks' ),
		value: 'right',
		icon: textAlignIcons.right,
	},
	{
		label: __( 'Blocksatz', 'cf65-blocks' ),
		value: 'justify',
		icon: textAlignIcons.justify,
	},
];

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Block-Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @param {boolean}                 [props.justify]     Blocksatz anbieten (Standard: ja).
 * @return {Element} Panel.
 */
export function AlignmentPanel( {
	attributes,
	setAttributes,
	justify = true,
} ) {
	const options = justify
		? ALIGN_OPTIONS
		: ALIGN_OPTIONS.filter( ( option ) => option.value !== 'justify' );
	return (
		<PanelBody title={ __( 'Ausrichtung', 'cf65-blocks' ) }>
			<ResponsiveSelect
				attributes={ attributes }
				setAttributes={ setAttributes }
				attribute="textAlign"
				label={ __( 'Textausrichtung', 'cf65-blocks' ) }
				options={ options }
			/>
		</PanelBody>
	);
}

const WEIGHT_OPTIONS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{ label: __( '100 – Haarfein', 'cf65-blocks' ), value: '100' },
	{ label: __( '200 – Extraleicht', 'cf65-blocks' ), value: '200' },
	{ label: __( '300 – Leicht', 'cf65-blocks' ), value: '300' },
	{ label: __( '400 – Normal', 'cf65-blocks' ), value: '400' },
	{ label: __( '500 – Medium', 'cf65-blocks' ), value: '500' },
	{ label: __( '600 – Halbfett', 'cf65-blocks' ), value: '600' },
	{ label: __( '700 – Fett', 'cf65-blocks' ), value: '700' },
	{ label: __( '800 – Extrafett', 'cf65-blocks' ), value: '800' },
	{ label: __( '900 – Schwarz', 'cf65-blocks' ), value: '900' },
];

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Block-Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @param {Array}                   [props.extraColors] Weitere Einträge für PanelColorSettings.
 * @param {Element}                 [props.children]    Weitere Bedienelemente im Panel „Farben“.
 * @return {Element} Panels.
 */
export function TypographyColorPanels( {
	attributes,
	setAttributes,
	extraColors = [],
	children,
} ) {
	return (
		<>
			<PanelBody title={ __( 'Typografie', 'cf65-blocks' ) }>
				<ResponsiveLength
					attributes={ attributes }
					setAttributes={ setAttributes }
					attribute="fontSize"
					label={ __( 'Schriftgrösse', 'cf65-blocks' ) }
				/>
				<SelectControl
					__nextHasNoMarginBottom
					__next40pxDefaultSize
					label={ __( 'Schriftstärke', 'cf65-blocks' ) }
					value={ attributes.fontWeight ?? '' }
					options={ WEIGHT_OPTIONS }
					onChange={ ( next ) =>
						setAttributes( { fontWeight: next || undefined } )
					}
				/>
			</PanelBody>
			<ColorPanel
				title={ __( 'Farben', 'cf65-blocks' ) }
				colorSettings={ [
					{
						label: __( 'Text', 'cf65-blocks' ),
						value: attributes.textColor,
						onChange: ( next ) =>
							setAttributes( { textColor: next } ),
						hover: {
							value: attributes.textColorHover,
							onChange: ( next ) =>
								setAttributes( { textColorHover: next } ),
						},
					},
					...extraColors,
				] }
			>
				{ children }
			</ColorPanel>
		</>
	);
}
