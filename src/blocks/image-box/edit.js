import {
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { PanelBody, ToggleControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import ColorPanel from '../../components/color-panel';
import ContentControls from '../../components/content-controls';
import { FilterControl } from '../../components/effect-controls';
import HoverField from '../../components/hover-field';
import { OverlayPanel } from '../../components/image-panels';
import InspectorTabs from '../../components/inspector-tabs';
import LengthControl from '../../components/length-control';
import LinkPanel from '../../components/link-panel';
import { TEXT_ALIGN_OPTIONS, VERTICAL_OPTIONS } from '../../components/options';
import NumberSlider from '../../components/number-slider';
import ResponsiveLength from '../../components/responsive-length';
import ResponsiveSelect from '../../components/responsive-select';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;

const TEMPLATE = [ [ 'cf65/heading', { level: 3 } ], [ 'cf65/text' ] ];

export default function Edit( {
	attributes,
	setAttributes,
	clientId,
	context,
} ) {
	const { uniqueId } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const blockProps = useBlockProps( {
		className: blockClassName( 'image-box', uniqueId ),
	} );
	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		template: TEMPLATE,
		templateLock: false,
	} );
	const props = { attributes, setAttributes };

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<>
							<PanelBody
								title={ __( 'Bild-Box', 'cf65-blocks' ) }
							>
								<ResponsiveLength
									{ ...props }
									attribute="minHeight"
									label={ __( 'Mindesthöhe', 'cf65-blocks' ) }
								/>
								<ResponsiveSelect
									{ ...props }
									attribute="verticalAlign"
									label={ __(
										'Inhalt vertikal',
										'cf65-blocks'
									) }
									options={ VERTICAL_OPTIONS }
								/>
								<ResponsiveSelect
									{ ...props }
									attribute="textAlign"
									label={ __(
										'Textausrichtung',
										'cf65-blocks'
									) }
									options={ TEXT_ALIGN_OPTIONS }
								/>
								<ResponsiveLength
									{ ...props }
									attribute="gap"
									label={ __(
										'Abstand zwischen Elementen',
										'cf65-blocks'
									) }
								/>
								<ContentControls
									{ ...props }
									height={ false }
									last={ false }
								/>
							</PanelBody>
							<PanelBody
								title={ __(
									'Erst bei Hover zeigen',
									'cf65-blocks'
								) }
								initialOpen={ false }
							>
								<ToggleControl
									__nextHasNoMarginBottom
									label={ __(
										'Überschriften',
										'cf65-blocks'
									) }
									checked={ attributes.revealTitle === '0' }
									onChange={ ( next ) =>
										setAttributes( {
											revealTitle: next ? '0' : undefined,
										} )
									}
								/>
								<ToggleControl
									__nextHasNoMarginBottom
									label={ __(
										'Übrige Blöcke',
										'cf65-blocks'
									) }
									checked={ attributes.revealContent === '0' }
									onChange={ ( next ) =>
										setAttributes( {
											revealContent: next
												? '0'
												: undefined,
										} )
									}
								/>
								{ ( attributes.revealTitle ||
									attributes.revealContent ) && (
									<LengthControl
										label={ __(
											'Verschiebung beim Einblenden',
											'cf65-blocks'
										) }
										value={ attributes.revealShift }
										onChange={ ( next ) =>
											setAttributes( {
												revealShift: next,
											} )
										}
									/>
								) }
								<p className="components-base-control__help">
									{ __(
										'Im Editor, auf Geräten ohne Maus und beim Bedienen mit der Tastatur ist der Inhalt immer sichtbar.',
										'cf65-blocks'
									) }
								</p>
							</PanelBody>
							<LinkPanel
								{ ...props }
								postType={ context?.postType }
								labelAttribute="linkLabel"
								help={ __(
									'Gilt für die ganze Box. Buttons und Links darin behalten ihr eigenes Ziel.',
									'cf65-blocks'
								) }
							/>
						</>
					}
					style={
						<>
							<ColorPanel
								title={ __( 'Farben', 'cf65-blocks' ) }
								colorSettings={ [
									{
										label: __( 'Text', 'cf65-blocks' ),
										value: attributes.textColor,
										onChange: ( next ) =>
											setAttributes( {
												textColor: next,
											} ),
										hover: {
											value: attributes.textColorHover,
											onChange: ( next ) =>
												setAttributes( {
													textColorHover: next,
												} ),
										},
									},
								] }
							/>
							<PanelBody
								title={ __( 'Zoom & Filter', 'cf65-blocks' ) }
								initialOpen={ false }
							>
								<HoverField { ...props } attribute="zoom">
									{ ( { inherited, name, ...field } ) => (
										<NumberSlider
											{ ...field }
											label={ __(
												'Zoom',
												'cf65-blocks'
											) }
											fallback={ Number(
												inherited ?? 1
											) }
											min={ 1 }
											max={ 3 }
											step={ 0.05 }
										/>
									) }
								</HoverField>
								<FilterControl
									{ ...props }
									attribute="imageFilter"
									label={ __( 'Filter', 'cf65-blocks' ) }
								/>
							</PanelBody>
							<OverlayPanel { ...props } opacity={ 0.4 } />
						</>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<div { ...innerBlocksProps } />
		</>
	);
}
