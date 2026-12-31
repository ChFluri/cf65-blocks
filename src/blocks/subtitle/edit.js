import {
	InspectorControls,
	RichText,
	useBlockProps,
} from '@wordpress/block-editor';
import { __ } from '@wordpress/i18n';

import InspectorTabs from '../../components/inspector-tabs';
import {
	AlignmentPanel,
	TextStylePanels,
} from '../../components/text-style-panels';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { uniqueId, content } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const blockProps = useBlockProps( {
		className: blockClassName( 'subtitle', uniqueId ),
	} );
	const props = { attributes, setAttributes };

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={ <AlignmentPanel { ...props } /> }
					style={ <TextStylePanels { ...props } /> }
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<RichText
				{ ...blockProps }
				identifier="content"
				tagName="p"
				value={ content }
				onChange={ ( next ) => setAttributes( { content: next } ) }
				placeholder={ __( 'Untertitel eingeben …', 'cf65-blocks' ) }
			/>
		</>
	);
}
