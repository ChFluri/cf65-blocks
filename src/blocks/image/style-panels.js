/**
 * Tab „Style“ des Bildes.
 */
import { PanelBody } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import { CornersControl } from '../../components/box-panels';
import ColorPanel from '../../components/color-panel';
import { FilterControl, ShadowControl } from '../../components/effect-controls';
import { CropPanel, OverlayPanel, RATIOS } from '../../components/image-panels';
import ResponsiveLength from '../../components/responsive-length';
import ResponsiveSelect from '../../components/responsive-select';

/**
 * @param {Object}                  props
 * @param {string|null}             props.src           Angezeigtes Bild.
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panels.
 */
export default function StylePanels( { src, attributes, setAttributes } ) {
	const props = { attributes, setAttributes };
	const set = ( attribute ) => ( next ) =>
		setAttributes( { [ attribute ]: next } );

	return (
		<>
			<PanelBody title={ __( 'Grösse & Form', 'cf65-blocks' ) }>
				<ResponsiveLength
					{ ...props }
					attribute="imageWidth"
					label={ __( 'Breite', 'cf65-blocks' ) }
				/>
				<ResponsiveLength
					{ ...props }
					attribute="imageHeight"
					label={ __( 'Höhe', 'cf65-blocks' ) }
				/>
				<ResponsiveSelect
					{ ...props }
					attribute="aspectRatio"
					label={ __( 'Seitenverhältnis', 'cf65-blocks' ) }
					options={ RATIOS }
				/>
				<CornersControl { ...props } />
			</PanelBody>
			<CropPanel { ...props } src={ src } />
			<PanelBody
				title={ __( 'Bildschatten & Filter', 'cf65-blocks' ) }
				initialOpen={ false }
			>
				<ShadowControl
					{ ...props }
					attribute="imageShadow"
					label={ __( 'Bildschatten', 'cf65-blocks' ) }
				/>
				<FilterControl
					{ ...props }
					attribute="imageFilter"
					label={ __( 'Filter', 'cf65-blocks' ) }
				/>
			</PanelBody>
			<OverlayPanel { ...props } />
			<ColorPanel
				title={ __( 'Farben', 'cf65-blocks' ) }
				initialOpen={ false }
				colorSettings={ [
					{
						label: __( 'Bildunterschrift', 'cf65-blocks' ),
						value: attributes.captionColor,
						onChange: set( 'captionColor' ),
					},
				] }
			/>
		</>
	);
}
