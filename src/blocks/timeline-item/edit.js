import {
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { PanelBody } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import ColorPanel from '../../components/color-panel';
import InspectorTabs from '../../components/inspector-tabs';
import ResponsiveLength from '../../components/responsive-length';
import { AlignmentPanel } from '../../components/text-style-panels';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;

// Datum, Titel, Text; danach frei ergänzbar.
const TEMPLATE = [
	[ 'cf65/subtitle' ],
	[ 'cf65/heading', { level: 3 } ],
	[ 'cf65/text' ],
];

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { uniqueId } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const blockProps = useBlockProps( {
		className: blockClassName( 'timeline-item', uniqueId ),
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
							<AlignmentPanel { ...props } justify={ false } />
							<PanelBody
								title={ __( 'Anordnung', 'cf65-blocks' ) }
							>
								<ResponsiveLength
									{ ...props }
									attribute="gap"
									label={ __(
										'Abstand der Blöcke',
										'cf65-blocks'
									) }
								/>
							</PanelBody>
						</>
					}
					style={
						<ColorPanel
							title={ __( 'Farben', 'cf65-blocks' ) }
							colorSettings={ [
								{
									label: __(
										'Punkt (leer: wie Zeitleiste)',
										'cf65-blocks'
									),
									value: attributes.markerColor,
									onChange: ( next ) =>
										setAttributes( { markerColor: next } ),
								},
								{
									label: __(
										'Rahmen des Punkts',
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
										setAttributes( { textColor: next } ),
								},
							] }
						/>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<div { ...innerBlocksProps } />
		</>
	);
}
