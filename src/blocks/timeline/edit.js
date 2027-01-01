import {
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { PanelBody, SelectControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import ColorPanel from '../../components/color-panel';
import InspectorTabs from '../../components/inspector-tabs';
import LengthControl from '../../components/length-control';
import ResponsiveLength from '../../components/responsive-length';
import { withPanels } from '../../extensions/panels/definitions';
import { useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';
import { timelineClassName } from './save';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;
const ALLOWED_BLOCKS = [ 'cf65/timeline-item' ];
const TEMPLATE = [
	[ 'cf65/timeline-item' ],
	[ 'cf65/timeline-item' ],
	[ 'cf65/timeline-item' ],
];

const LAYOUT_OPTIONS = [
	{ label: __( 'Einträge rechts der Linie', 'cf65-blocks' ), value: 'left' },
	{ label: __( 'Abwechselnd', 'cf65-blocks' ), value: 'alternate' },
];

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { uniqueId } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const blockProps = useBlockProps( {
		className: timelineClassName( attributes ),
	} );
	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		allowedBlocks: ALLOWED_BLOCKS,
		template: TEMPLATE,
	} );
	const props = { attributes, setAttributes };

	const length = ( attr, label ) => (
		<LengthControl
			label={ label }
			value={ attributes[ attr ] }
			onChange={ ( next ) => setAttributes( { [ attr ]: next } ) }
		/>
	);

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<PanelBody title={ __( 'Zeitleiste', 'cf65-blocks' ) }>
							<SelectControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __( 'Anordnung', 'cf65-blocks' ) }
								help={ __(
									'„Abwechselnd“ gilt ab Tablet-Breite; auf Mobilgeräten stehen alle Einträge rechts der Linie.',
									'cf65-blocks'
								) }
								value={ attributes.layout }
								options={ LAYOUT_OPTIONS }
								onChange={ ( next ) =>
									setAttributes( { layout: next } )
								}
							/>
							<ResponsiveLength
								{ ...props }
								attribute="gap"
								label={ __(
									'Abstand zwischen Einträgen',
									'cf65-blocks'
								) }
							/>
							<ResponsiveLength
								{ ...props }
								attribute="gutter"
								label={ __(
									'Abstand zur Linie',
									'cf65-blocks'
								) }
							/>
						</PanelBody>
					}
					style={
						<>
							<PanelBody
								title={ __(
									'Linie und Punkte',
									'cf65-blocks'
								) }
							>
								{ length(
									'lineWidth',
									__( 'Linienbreite', 'cf65-blocks' )
								) }
								{ length(
									'markerSize',
									__( 'Punktgrösse', 'cf65-blocks' )
								) }
								{ length(
									'markerRadius',
									__(
										'Eckenradius der Punkte',
										'cf65-blocks'
									)
								) }
								{ length(
									'markerBorderWidth',
									__(
										'Rahmenbreite der Punkte',
										'cf65-blocks'
									)
								) }
								{ length(
									'markerTop',
									__(
										'Abstand der Punkte von oben',
										'cf65-blocks'
									)
								) }
							</PanelBody>
							<ColorPanel
								title={ __( 'Farben', 'cf65-blocks' ) }
								colorSettings={ [
									{
										label: __( 'Linie', 'cf65-blocks' ),
										value: attributes.lineColor,
										onChange: ( next ) =>
											setAttributes( {
												lineColor: next,
											} ),
									},
									{
										label: __(
											'Zweite Linienfarbe (Verlauf)',
											'cf65-blocks'
										),
										value: attributes.lineColor2,
										onChange: ( next ) =>
											setAttributes( {
												lineColor2: next,
											} ),
									},
									{
										label: __( 'Punkte', 'cf65-blocks' ),
										value: attributes.markerColor,
										onChange: ( next ) =>
											setAttributes( {
												markerColor: next,
											} ),
									},
									{
										label: __(
											'Rahmen der Punkte',
											'cf65-blocks'
										),
										value: attributes.markerBorderColor,
										onChange: ( next ) =>
											setAttributes( {
												markerBorderColor: next,
											} ),
									},
									{
										label: __( 'Text', 'cf65-blocks' ),
										value: attributes.textColor,
										onChange: ( next ) =>
											setAttributes( {
												textColor: next,
											} ),
									},
								] }
							/>
						</>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<div { ...innerBlocksProps } />
		</>
	);
}
