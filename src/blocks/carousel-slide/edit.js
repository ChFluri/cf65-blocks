/**
 * Editor: Inhalt der Folie. Welche Folie sichtbar ist, steuert das
 * Carousel.
 */
import {
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { PanelBody } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import InspectorTabs from '../../components/inspector-tabs';
import { TEXT_ALIGN_OPTIONS } from '../../components/options';
import ResponsiveLength from '../../components/responsive-length';
import ResponsiveSelect from '../../components/responsive-select';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import InnerBlocksPanel from '../column/inner-blocks-panel';
import metadata from './block.json';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;
const TEMPLATE = [ [ 'cf65/text' ] ];

/** Frühere Einstellung „Inhalt senkrecht“ als `justifyContent`. */
const LEGACY_ALIGN = {
	start: 'flex-start',
	center: 'center',
	end: 'flex-end',
};

/**
 * `verticalAlign` erscheint im Panel als `justifyContent` und wird beim
 * ersten Ändern davon abgelöst.
 *
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {{attributes: Object, setAttributes: (attrs: Object) => void}} Props für das Panel.
 */
function withLegacyAlign( { attributes, setAttributes } ) {
	const legacy = LEGACY_ALIGN[ attributes.verticalAlign ];
	if ( ! legacy || attributes.justifyContent ) {
		return { attributes, setAttributes };
	}
	return {
		attributes: { ...attributes, justifyContent: { desktop: legacy } },
		setAttributes: ( next ) =>
			setAttributes(
				'justifyContent' in next
					? { ...next, verticalAlign: undefined }
					: next
			),
	};
}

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

	const props = { attributes, setAttributes };

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<>
							<PanelBody title={ __( 'Folie', 'cf65-blocks' ) }>
								<ResponsiveLength
									{ ...props }
									attribute="minHeight"
									label={ __( 'Mindesthöhe', 'cf65-blocks' ) }
								/>
								<ResponsiveSelect
									{ ...props }
									attribute="textAlign"
									label={ __(
										'Textausrichtung',
										'cf65-blocks'
									) }
									options={ TEXT_ALIGN_OPTIONS }
								/>
							</PanelBody>
							<InnerBlocksPanel
								{ ...withLegacyAlign( props ) }
								title={ __(
									'Inhalt der Folie',
									'cf65-blocks'
								) }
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
