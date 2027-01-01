import {
	InspectorControls,
	store as blockEditorStore,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { useSelect } from '@wordpress/data';
import { __ } from '@wordpress/i18n';

import ColorPanel from '../../components/color-panel';
import InspectorTabs from '../../components/inspector-tabs';
import { withPanels } from '../../extensions/panels/definitions';
import { useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';
import { LayoutPanels } from './panels';
import { cardClassName } from './save';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;

export const TEMPLATE = [
	[ 'cf65/image' ],
	[ 'cf65/heading', { level: 3 } ],
	[ 'cf65/text' ],
	[ 'cf65/button' ],
];

export default function Edit( {
	attributes,
	setAttributes,
	clientId,
	context,
} ) {
	const { uniqueId } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const hasImage = useSelect(
		( select ) =>
			select( blockEditorStore )
				.getBlocks( clientId )
				.some( ( { name } ) => name === 'cf65/image' ),
		[ clientId ]
	);
	const blockProps = useBlockProps( {
		className: cardClassName( attributes ),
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
						<LayoutPanels
							{ ...props }
							postType={ context?.postType }
							hasImage={ hasImage }
						/>
					}
					style={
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
											setAttributes( {
												textColorHover: next,
											} ),
									},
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
