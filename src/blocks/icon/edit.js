import { InspectorControls, useBlockProps } from '@wordpress/block-editor';
import { PanelBody, SelectControl, TextControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import {
	BorderShadowPanel,
	CornersControl,
	HoverEffectControl,
} from '../../components/box-panels';
import ColorPanel from '../../components/color-panel';
import { GradientControl } from '../../advanced/controls';
import { IconGradientDefs, iconStyleOutput } from '../../advanced/icon-style';
import { BLOB_OPTIONS } from '../../advanced/shapes';
import IconEffects from '../../components/icon-effects';
import InspectorTabs from '../../components/inspector-tabs';
import LinkPanel from '../../components/link-panel';
import ResponsiveLength from '../../components/responsive-length';
import { sideList } from '../../components/side-list';
import SidesControl from '../../components/sides-control';
import { AlignmentPanel } from '../../components/text-style-panels';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import IconPicker from '../../icons/icon-picker';
import { IconSlot } from '../../icons/library';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;

const SHAPE_OPTIONS = [
	{ value: '', label: __( 'Eigene (Eckenradius)', 'cf65-blocks' ) },
	{ value: 'circle', label: __( 'Kreis', 'cf65-blocks' ) },
	{ value: 'square', label: __( 'Quadrat', 'cf65-blocks' ) },
	{ value: 'rounded', label: __( 'Abgerundet', 'cf65-blocks' ) },
	{ value: 'blob', label: __( 'Blob', 'cf65-blocks' ) },
];

// Der gemeinsame Wert ist älter und gilt für alle Geräte (Text statt Objekt).
const SHAPE_PADDING = [ { attribute: 'shapePadding', plain: true } ];
const SHAPE_PADDING_SIDES = sideList( 'shapePadding', 'shapePadding' );

export default function Edit( {
	attributes,
	setAttributes,
	clientId,
	context,
} ) {
	const { uniqueId, icon, label } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	// Verläufe und Hintergrundform wie im Frontend (AdvancedRenderer).
	const decor = iconStyleOutput( attributes );
	const blockProps = useBlockProps( {
		className: [
			blockClassName( 'icon', uniqueId ),
			...decor.classes,
		].join( ' ' ),
		style: decor.vars,
	} );
	const props = { attributes, setAttributes };

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<>
							<PanelBody title={ __( 'Icon', 'cf65-blocks' ) }>
								<IconPicker
									label={ __( 'Icon', 'cf65-blocks' ) }
									value={ icon }
									onChange={ ( next ) =>
										setAttributes( { icon: next } )
									}
								/>
								<TextControl
									__nextHasNoMarginBottom
									__next40pxDefaultSize
									label={ __(
										'Beschriftung für Screenreader',
										'cf65-blocks'
									) }
									help={ __(
										'Leer lassen, wenn das Icon nur Dekoration ist.',
										'cf65-blocks'
									) }
									value={ label ?? '' }
									onChange={ ( next ) =>
										setAttributes( { label: next } )
									}
								/>
							</PanelBody>
							<LinkPanel
								{ ...props }
								postType={ context?.postType }
								warning={
									! label?.trim()
										? __(
												'Ohne Beschriftung ist der Link für Screenreader nicht verständlich.',
												'cf65-blocks'
											)
										: undefined
								}
							/>
							<AlignmentPanel { ...props } justify={ false } />
						</>
					}
					style={
						<>
							<PanelBody
								title={ __(
									'Grösse & Effekte',
									'cf65-blocks'
								) }
							>
								<ResponsiveLength
									{ ...props }
									attribute="size"
									label={ __( 'Grösse', 'cf65-blocks' ) }
								/>
								<IconEffects { ...props } />
								<HoverEffectControl { ...props } />
							</PanelBody>
							<ColorPanel
								title={ __( 'Farben', 'cf65-blocks' ) }
								colorSettings={ [
									{
										label: __( 'Icon', 'cf65-blocks' ),
										value: attributes.color,
										onChange: ( next ) =>
											setAttributes( { color: next } ),
										hover: {
											value: attributes.colorHover,
											onChange: ( next ) =>
												setAttributes( {
													colorHover: next,
												} ),
										},
									},
									{
										label: __( 'Form', 'cf65-blocks' ),
										value: attributes.shapeColor,
										onChange: ( next ) =>
											setAttributes( {
												shapeColor: next,
											} ),
										hover: {
											value: attributes.shapeColorHover,
											onChange: ( next ) =>
												setAttributes( {
													shapeColorHover: next,
												} ),
										},
									},
								] }
							/>
							<PanelBody
								title={ __( 'Hintergrundform', 'cf65-blocks' ) }
							>
								<SelectControl
									__nextHasNoMarginBottom
									__next40pxDefaultSize
									label={ __( 'Form', 'cf65-blocks' ) }
									value={ attributes.shapeType ?? '' }
									options={ SHAPE_OPTIONS }
									onChange={ ( next ) =>
										setAttributes( {
											shapeType: next || undefined,
										} )
									}
									help={ __(
										'Sichtbar mit einer Formfarbe oder einem Verlauf.',
										'cf65-blocks'
									) }
								/>
								{ attributes.shapeType === 'blob' && (
									<SelectControl
										__nextHasNoMarginBottom
										__next40pxDefaultSize
										label={ __( 'Blob', 'cf65-blocks' ) }
										value={
											attributes.shapeBlob ??
											BLOB_OPTIONS[ 0 ].value
										}
										options={ BLOB_OPTIONS }
										onChange={ ( next ) =>
											setAttributes( { shapeBlob: next } )
										}
									/>
								) }
								<SidesControl
									{ ...props }
									label={ __(
										'Innenabstand',
										'cf65-blocks'
									) }
									shared={ SHAPE_PADDING }
									sides={ SHAPE_PADDING_SIDES }
								/>
								{ ! attributes.shapeType && (
									<CornersControl
										{ ...props }
										attribute="shapeRadius"
									/>
								) }
							</PanelBody>
							{ /* Die Maske des Blobs schneidet Rahmen und Schatten ab. */ }
							{ attributes.shapeType !== 'blob' && (
								<BorderShadowPanel
									{ ...props }
									prefix="shape"
								/>
							) }
							<PanelBody
								title={ __( 'Verläufe', 'cf65-blocks' ) }
								initialOpen={ false }
							>
								<GradientControl
									label={ __( 'Icon', 'cf65-blocks' ) }
									value={ attributes.iconGradient }
									onChange={ ( next ) =>
										setAttributes( { iconGradient: next } )
									}
								/>
								<GradientControl
									label={ __( 'Form', 'cf65-blocks' ) }
									value={ attributes.shapeGradient }
									onChange={ ( next ) =>
										setAttributes( { shapeGradient: next } )
									}
								/>
							</PanelBody>
						</>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<div { ...blockProps }>
				<IconGradientDefs gradient={ decor.iconGradient } />
				<IconSlot name={ icon } label={ label } edit />
			</div>
		</>
	);
}
