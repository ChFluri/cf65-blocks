/**
 * Inspector: Inhalt, Bild und Button der festen Layouts (Karte, Liste).
 */
import { PanelBody, SelectControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import { textAlignIcons } from '../../components/control-icons';
import LengthControl from '../../components/length-control';
import NumberSlider from '../../components/number-slider';
import ResponsiveLength from '../../components/responsive-length';
import ResponsiveSelect from '../../components/responsive-select';

const RATIO_OPTIONS = [
	{ label: __( 'Standard (16:9)', 'cf65-blocks' ), value: '' },
	{ label: '3:2', value: '3/2' },
	{ label: '4:3', value: '4/3' },
	{ label: '1:1', value: '1/1' },
	{ label: __( 'Original', 'cf65-blocks' ), value: 'auto' },
];

// `start`/`end` gelten für `text-align` und `align-self` (Button) zugleich.
const ALIGN_OPTIONS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{
		label: __( 'Links', 'cf65-blocks' ),
		value: 'start',
		icon: textAlignIcons.left,
	},
	{
		label: __( 'Zentriert', 'cf65-blocks' ),
		value: 'center',
		icon: textAlignIcons.center,
	},
	{
		label: __( 'Rechts', 'cf65-blocks' ),
		value: 'end',
		icon: textAlignIcons.right,
	},
];

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panel.
 */
export function ContentPanel( props ) {
	return (
		<PanelBody title={ __( 'Ausrichtung', 'cf65-blocks' ) }>
			<ResponsiveSelect
				{ ...props }
				attribute="textAlign"
				label={ __( 'Textausrichtung', 'cf65-blocks' ) }
				options={ ALIGN_OPTIONS }
			/>
			<ResponsiveLength
				{ ...props }
				attribute="contentGap"
				label={ __( 'Abstand der Elemente', 'cf65-blocks' ) }
			/>
		</PanelBody>
	);
}

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panel.
 */
export function ImagePanel( props ) {
	const { attributes, setAttributes } = props;
	return (
		<PanelBody title={ __( 'Bild', 'cf65-blocks' ) } initialOpen={ false }>
			<SelectControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ __( 'Bildformat', 'cf65-blocks' ) }
				value={ attributes.imageRatio ?? '' }
				options={ RATIO_OPTIONS }
				onChange={ ( next ) =>
					setAttributes( { imageRatio: next || undefined } )
				}
			/>
			<ResponsiveLength
				{ ...props }
				attribute="imageHeight"
				label={ __( 'Höhe', 'cf65-blocks' ) }
			/>
			<LengthControl
				label={ __( 'Eckenradius', 'cf65-blocks' ) }
				value={ attributes.imageRadius }
				onChange={ ( next ) => setAttributes( { imageRadius: next } ) }
			/>
			<NumberSlider
				label={ __( 'Zoom bei Hover', 'cf65-blocks' ) }
				value={ attributes.imageZoomHover }
				onChange={ ( next ) =>
					setAttributes( { imageZoomHover: next } )
				}
				fallback={ 1 }
				min={ 1 }
				max={ 2 }
				step={ 0.05 }
			/>
		</PanelBody>
	);
}

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panel.
 */
export function ButtonPanel( props ) {
	const { attributes, setAttributes } = props;
	return (
		<PanelBody
			title={ __( 'Button', 'cf65-blocks' ) }
			initialOpen={ false }
		>
			<ResponsiveLength
				{ ...props }
				attribute="buttonPaddingBlock"
				label={ __( 'Innenabstand oben/unten', 'cf65-blocks' ) }
			/>
			<ResponsiveLength
				{ ...props }
				attribute="buttonPaddingInline"
				label={ __( 'Innenabstand links/rechts', 'cf65-blocks' ) }
			/>
			<LengthControl
				label={ __( 'Eckenradius', 'cf65-blocks' ) }
				value={ attributes.buttonRadius }
				onChange={ ( next ) => setAttributes( { buttonRadius: next } ) }
			/>
			<LengthControl
				label={ __( 'Rahmenbreite', 'cf65-blocks' ) }
				value={ attributes.buttonBorderWidth }
				onChange={ ( next ) =>
					setAttributes( { buttonBorderWidth: next } )
				}
				maxPx={ 20 }
			/>
		</PanelBody>
	);
}
