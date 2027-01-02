import {
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { PanelBody, ToggleControl, SelectControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import ColorPanel from '../../components/color-panel';
import InspectorTabs from '../../components/inspector-tabs';
import { WEIGHT_OPTIONS } from '../../components/text-style-panels';
import ResponsiveLength from '../../components/responsive-length';
import { sideList } from '../../components/side-list';
import SidesControl from '../../components/sides-control';
import { TitleLevelControl } from '../../components/title-level';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import IconPicker from '../../icons/icon-picker';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';

const CONTENT_PADDING = [ { attribute: 'contentPadding' } ];
const CONTENT_PADDING_SIDES = sideList( 'contentPadding', 'contentPadding' );
const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;
const ALLOWED_BLOCKS = [ 'cf65/accordion-item' ];
const TEMPLATE = [
	[ 'cf65/accordion-item', {}, [ [ 'cf65/text' ] ] ],
	[ 'cf65/accordion-item', {}, [ [ 'cf65/text' ] ] ],
	[ 'cf65/accordion-item', {}, [ [ 'cf65/text' ] ] ],
];

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { uniqueId } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const blockProps = useBlockProps( {
		className: blockClassName( 'accordion', uniqueId ),
	} );
	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		allowedBlocks: ALLOWED_BLOCKS,
		template: TEMPLATE,
	} );
	const props = { attributes, setAttributes };

	const color = ( attr, label ) => ( {
		label,
		value: attributes[ attr ],
		onChange: ( next ) => setAttributes( { [ attr ]: next } ),
	} );

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<PanelBody title={ __( 'Accordion', 'cf65-blocks' ) }>
							<ToggleControl
								__nextHasNoMarginBottom
								label={ __(
									'Immer nur einen Eintrag öffnen',
									'cf65-blocks'
								) }
								help={ __(
									'Öffnen eines Eintrags schliesst die anderen (auf der Website).',
									'cf65-blocks'
								) }
								checked={ !! attributes.exclusive }
								onChange={ ( next ) =>
									setAttributes( { exclusive: next } )
								}
							/>
							<TitleLevelControl
								value={ attributes.titleLevel }
								onChange={ ( next ) =>
									setAttributes( { titleLevel: next } )
								}
							/>
							<IconPicker
								label={ __( 'Icon', 'cf65-blocks' ) }
								help={ __(
									'Dreht sich beim Öffnen um 180°.',
									'cf65-blocks'
								) }
								allowReset
								value={ attributes.icon }
								onChange={ ( next ) =>
									setAttributes( { icon: next } )
								}
							/>
							<ToggleControl
								__nextHasNoMarginBottom
								label={ __(
									'Icon vor dem Titel',
									'cf65-blocks'
								) }
								checked={ attributes.iconSide === '-1' }
								onChange={ ( next ) =>
									setAttributes( {
										iconSide: next ? '-1' : undefined,
									} )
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
								attribute="titlePadding"
								label={ __(
									'Innenabstand Titel',
									'cf65-blocks'
								) }
							/>
							<SidesControl
								{ ...props }
								label={ __(
									'Innenabstand Inhalt',
									'cf65-blocks'
								) }
								shared={ CONTENT_PADDING }
								sides={ CONTENT_PADDING_SIDES }
							/>
							<ResponsiveLength
								{ ...props }
								attribute="iconSize"
								label={ __( 'Icon-Grösse', 'cf65-blocks' ) }
							/>
						</PanelBody>
					}
					style={
						<>
							<PanelBody
								title={ __(
									'Titel der Einträge',
									'cf65-blocks'
								) }
							>
								<ResponsiveLength
									{ ...props }
									attribute="titleSize"
									label={ __(
										'Schriftgrösse',
										'cf65-blocks'
									) }
								/>
								<SelectControl
									__nextHasNoMarginBottom
									__next40pxDefaultSize
									label={ __(
										'Schriftstärke',
										'cf65-blocks'
									) }
									value={ attributes.titleWeight ?? '' }
									options={ WEIGHT_OPTIONS }
									onChange={ ( next ) =>
										setAttributes( {
											titleWeight: next || undefined,
										} )
									}
								/>
							</PanelBody>
							<ColorPanel
								title={ __( 'Farben', 'cf65-blocks' ) }
								colorSettings={ [
									color(
										'titleColor',
										__( 'Titel', 'cf65-blocks' )
									),
									color(
										'titleBackground',
										__( 'Titel-Hintergrund', 'cf65-blocks' )
									),
									color(
										'titleHoverColor',
										__( 'Titel (Hover)', 'cf65-blocks' )
									),
									color(
										'titleHoverBackground',
										__(
											'Titel-Hintergrund (Hover)',
											'cf65-blocks'
										)
									),
									color(
										'titleOpenColor',
										__( 'Titel (geöffnet)', 'cf65-blocks' )
									),
									color(
										'titleOpenBackground',
										__(
											'Titel-Hintergrund (geöffnet)',
											'cf65-blocks'
										)
									),
									color(
										'iconColor',
										__( 'Icon', 'cf65-blocks' )
									),
									color(
										'iconOpenColor',
										__( 'Icon (geöffnet)', 'cf65-blocks' )
									),
									color(
										'dividerColor',
										__( 'Trennlinie', 'cf65-blocks' )
									),
									color(
										'textColor',
										__( 'Text', 'cf65-blocks' )
									),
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
