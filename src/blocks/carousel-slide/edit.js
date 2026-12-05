/**
 * Editor: Inhalt der Folie. Welche Folie sichtbar ist, steuert das
 * Carousel.
 */
import {
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { PanelBody, SelectControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import InspectorTabs from '../../components/inspector-tabs';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;
const TEMPLATE = [ [ 'cf65/text' ] ];

const ALIGN_OPTIONS = [
	{ label: __( 'Oben', 'cf65-blocks' ), value: '' },
	{ label: __( 'Mitte', 'cf65-blocks' ), value: 'center' },
	{ label: __( 'Unten', 'cf65-blocks' ), value: 'end' },
];

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { uniqueId } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const innerBlocksProps = useInnerBlocksProps(
		useBlockProps( {
			className: blockClassName( 'carousel-slide', uniqueId ),
		} ),
		{ template: TEMPLATE, templateLock: false }
	);

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<PanelBody title={ __( 'Folie', 'cf65-blocks' ) }>
							<SelectControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __(
									'Inhalt senkrecht',
									'cf65-blocks'
								) }
								value={ attributes.verticalAlign ?? '' }
								options={ ALIGN_OPTIONS }
								onChange={ ( next ) =>
									setAttributes( {
										verticalAlign: next || undefined,
									} )
								}
							/>
						</PanelBody>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<div { ...innerBlocksProps } />
		</>
	);
}
