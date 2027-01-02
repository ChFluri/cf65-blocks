import {
	InspectorControls,
	RichText,
	useBlockProps,
} from '@wordpress/block-editor';
import { __ } from '@wordpress/i18n';

import GradientFields from '../../components/gradient-fields';
import InspectorTabs from '../../components/inspector-tabs';
import LinkPanel from '../../components/link-panel';
import {
	AlignmentPanel,
	FontFields,
	TypographyColorPanels,
} from '../../components/text-style-panels';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import { IconSlot } from '../../icons/library';
import useBlockCss from '../../styles/use-block-css';
import { withPanels } from '../../extensions/panels/definitions';
import metadata from './block.json';
import { LINK_CLASS, TEXT_CLASS } from './save';
import ButtonStylePanels, { IconPanel } from './style-panels';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;

export default function Edit( {
	attributes,
	setAttributes,
	clientId,
	context,
} ) {
	const { uniqueId, icon, content } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );

	const blockProps = useBlockProps( {
		className: blockClassName( 'button', uniqueId ),
	} );
	const props = { attributes, setAttributes };
	const text = {
		identifier: 'content',
		tagName: 'div',
		value: content,
		onChange: ( next ) => setAttributes( { content: next } ),
		allowedFormats: [ 'core/bold', 'core/italic', 'cf65/dynamic' ],
		withoutInteractiveFormatting: true,
		placeholder: __( 'Button-Text …', 'cf65-blocks' ),
	};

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
							<IconPanel { ...props } />
							<AlignmentPanel { ...props } justify={ false } />
						</>
					}
					style={
						<>
							<TypographyColorPanels
								{ ...props }
								typography={ <FontFields { ...props } /> }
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
										hover: {
											value: attributes.backgroundColorHover,
											onChange: ( next ) =>
												setAttributes( {
													backgroundColorHover: next,
												} ),
										},
									},
								] }
							>
								<GradientFields
									{ ...props }
									label={ __(
										'Zweite Hintergrundfarbe (Verlauf)',
										'cf65-blocks'
									) }
									colorAttribute="backgroundColor2"
									angleAttribute="backgroundAngle"
								/>
							</TypographyColorPanels>
							<ButtonStylePanels { ...props } />
						</>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<div { ...blockProps }>
				{ icon ? (
					<div className={ LINK_CLASS }>
						<IconSlot name={ icon } edit />
						<RichText { ...text } className={ TEXT_CLASS } />
					</div>
				) : (
					<RichText { ...text } className={ LINK_CLASS } />
				) }
			</div>
		</>
	);
}
