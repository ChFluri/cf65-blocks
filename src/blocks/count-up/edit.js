/**
 * Editor: Die Zahl ist ein normaler Text; hochgezählt wird nur auf der
 * Website.
 */
import {
	InspectorControls,
	RichText,
	useBlockProps,
} from '@wordpress/block-editor';
import { PanelBody, RangeControl, TextControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import InspectorTabs from '../../components/inspector-tabs';
import { TEXT_ALIGN_OPTIONS } from '../../components/options';
import ResponsiveSelect from '../../components/responsive-select';
import { TextStylePanels } from '../../components/text-style-panels';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;

const OWN_NAMES = { fontSize: 'numberSize', textColor: 'numberColor' };

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { uniqueId, number } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const blockProps = useBlockProps( {
		className: blockClassName( 'count-up', uniqueId ),
	} );
	const props = { attributes, setAttributes };
	// Grösse und Farbe heissen hier von jeher `numberSize` und `numberColor`.
	const textProps = {
		attributes: {
			...attributes,
			fontSize: attributes.numberSize,
			textColor: attributes.numberColor,
		},
		setAttributes: ( next ) =>
			setAttributes(
				Object.fromEntries(
					Object.entries( next ).map( ( [ name, value ] ) => [
						OWN_NAMES[ name ] ?? name,
						value,
					] )
				)
			),
	};

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<PanelBody title={ __( 'Count Up', 'cf65-blocks' ) }>
							<TextControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								type="number"
								label={ __( 'Startwert', 'cf65-blocks' ) }
								help={ __(
									'Gezählt wird die erste Zahl im Text, vom Startwert bis zu ihr. Ohne JavaScript und bei „Bewegung reduzieren“ steht sofort der Endwert da.',
									'cf65-blocks'
								) }
								value={ String( attributes.start ?? 0 ) }
								onChange={ ( next ) =>
									setAttributes( {
										start: Number( next ) || 0,
									} )
								}
							/>
							<RangeControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __(
									'Dauer (Sekunden)',
									'cf65-blocks'
								) }
								min={ 0.1 }
								max={ 10 }
								step={ 0.1 }
								value={ attributes.duration }
								onChange={ ( next ) =>
									setAttributes( { duration: next ?? 2 } )
								}
							/>
							<ResponsiveSelect
								{ ...props }
								attribute="textAlign"
								label={ __( 'Textausrichtung', 'cf65-blocks' ) }
								options={ TEXT_ALIGN_OPTIONS }
							/>
						</PanelBody>
					}
					style={
						<TextStylePanels { ...textProps } lineHeight={ 1.1 } />
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<RichText
				{ ...blockProps }
				identifier="number"
				tagName="p"
				value={ number }
				allowedFormats={ [
					'core/bold',
					'core/italic',
					'cf65/dynamic',
				] }
				onChange={ ( next ) => setAttributes( { number: next } ) }
				placeholder={ __( 'z. B. 1200+', 'cf65-blocks' ) }
			/>
		</>
	);
}
