import {
	InspectorControls,
	RichText,
	useBlockProps,
} from '@wordpress/block-editor';
import { PanelBody } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import InspectorTabs from '../../components/inspector-tabs';
import LengthControl from '../../components/length-control';
import LinkPanel from '../../components/link-panel';
import ResponsiveLength from '../../components/responsive-length';
import {
	AlignmentPanel,
	TypographyColorPanels,
} from '../../components/text-style-panels';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import { withPanels } from '../../extensions/panels/definitions';
import metadata from './block.json';
import { LINK_CLASS } from './save';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;

export default function Edit( {
	attributes,
	setAttributes,
	clientId,
	context,
} ) {
	const { uniqueId, content } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );

	const blockProps = useBlockProps( {
		className: blockClassName( 'button', uniqueId ),
	} );
	const props = { attributes, setAttributes };

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<>
							<LinkPanel
								{ ...props }
								postType={ context?.postType }
								urlAttribute="url"
								tabAttribute="opensInNewTab"
							/>
							<AlignmentPanel { ...props } justify={ false } />
						</>
					}
					style={
						<>
							<TypographyColorPanels
								{ ...props }
								extraColors={ [
									{
										label: __(
											'Hintergrund',
											'cf65-blocks'
										),
										value: attributes.backgroundColor,
										onChange: ( next ) =>
											setAttributes( {
												backgroundColor: next,
											} ),
									},
									{
										label: __(
											'Hintergrund (Hover)',
											'cf65-blocks'
										),
										value: attributes.backgroundColorHover,
										onChange: ( next ) =>
											setAttributes( {
												backgroundColorHover: next,
											} ),
									},
								] }
							/>
							<PanelBody
								title={ __( 'Abstände & Form', 'cf65-blocks' ) }
							>
								<ResponsiveLength
									{ ...props }
									attribute="paddingBlock"
									label={ __(
										'Innenabstand vertikal',
										'cf65-blocks'
									) }
								/>
								<ResponsiveLength
									{ ...props }
									attribute="paddingInline"
									label={ __(
										'Innenabstand horizontal',
										'cf65-blocks'
									) }
								/>
								<LengthControl
									label={ __( 'Eckenradius', 'cf65-blocks' ) }
									value={ attributes.borderRadius }
									onChange={ ( next ) =>
										setAttributes( { borderRadius: next } )
									}
								/>
							</PanelBody>
						</>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<div { ...blockProps }>
				<RichText
					identifier="content"
					tagName="div"
					className={ LINK_CLASS }
					value={ content }
					onChange={ ( next ) => setAttributes( { content: next } ) }
					allowedFormats={ [
						'core/bold',
						'core/italic',
						'cf65/dynamic',
					] }
					withoutInteractiveFormatting
					placeholder={ __( 'Button-Text …', 'cf65-blocks' ) }
				/>
			</div>
		</>
	);
}
