import {
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';

import InspectorTabs from '../../components/inspector-tabs';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';
import { LayoutPanels, StylePanels } from './panels';
import { INNER_CLASS } from './save';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;

const TEMPLATE = [
	[ 'cf65/subtitle' ],
	[ 'cf65/heading', { level: 1 } ],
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
	const blockProps = useBlockProps( {
		className: blockClassName( 'hero', uniqueId ),
	} );
	const innerBlocksProps = useInnerBlocksProps(
		{ className: INNER_CLASS },
		{ template: TEMPLATE, templateLock: false }
	);
	const props = { attributes, setAttributes };

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<LayoutPanels
							{ ...props }
							postType={ context?.postType }
						/>
					}
					style={ <StylePanels { ...props } /> }
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<section { ...blockProps }>
				<div { ...innerBlocksProps } />
			</section>
		</>
	);
}
