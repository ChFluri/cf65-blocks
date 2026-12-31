import {
	InspectorControls,
	PanelColorSettings,
	useBlockProps,
} from '@wordpress/block-editor';
import { PanelBody, SelectControl, TextControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import { GradientControl } from '../../advanced/controls';
import { IconGradientDefs, iconStyleOutput } from '../../advanced/icon-style';
import { BLOB_OPTIONS } from '../../advanced/shapes';
import InspectorTabs from '../../components/inspector-tabs';
import LengthControl from '../../components/length-control';
import LinkPanel from '../../components/link-panel';
import ResponsiveLength from '../../components/responsive-length';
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
							<PanelBody title={ __( 'Grösse', 'cf65-blocks' ) }>
								<ResponsiveLength
									{ ...props }
									attribute="size"
									label={ __( 'Grösse', 'cf65-blocks' ) }
								/>
							</PanelBody>
							<PanelColorSettings
								title={ __( 'Farben', 'cf65-blocks' ) }
								colorSettings={ [
									{
										label: __( 'Icon', 'cf65-blocks' ),
										value: attributes.color,
										onChange: ( next ) =>
											setAttributes( { color: next } ),
									},
									{
										label: __(
											'Icon (Hover)',
											'cf65-blocks'
										),
										value: attributes.colorHover,
										onChange: ( next ) =>
											setAttributes( {
												colorHover: next,
											} ),
									},
									{
										label: __( 'Form', 'cf65-blocks' ),
										value: attributes.shapeColor,
										onChange: ( next ) =>
											setAttributes( {
												shapeColor: next,
											} ),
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
								<LengthControl
									label={ __(
										'Innenabstand',
										'cf65-blocks'
									) }
									value={ attributes.shapePadding }
									onChange={ ( next ) =>
										setAttributes( { shapePadding: next } )
									}
								/>
								{ ! attributes.shapeType && (
									<LengthControl
										label={ __(
											'Eckenradius',
											'cf65-blocks'
										) }
										value={ attributes.shapeRadius }
										onChange={ ( next ) =>
											setAttributes( {
												shapeRadius: next,
											} )
										}
									/>
								) }
							</PanelBody>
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
