import {
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { PanelBody, ToggleControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import ColorPanel from '../../components/color-panel';
import InspectorTabs from '../../components/inspector-tabs';
import ResponsiveLength from '../../components/responsive-length';
import { TitleLevelControl } from '../../components/title-level';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import IconPicker from '../../icons/icon-picker';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';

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
							<ResponsiveLength
								{ ...props }
								attribute="contentPadding"
								label={ __(
									'Innenabstand Inhalt',
									'cf65-blocks'
								) }
							/>
							<ResponsiveLength
								{ ...props }
								attribute="iconSize"
								label={ __( 'Icon-Grösse', 'cf65-blocks' ) }
							/>
						</PanelBody>
					}
					style={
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
									'dividerColor',
									__( 'Trennlinie', 'cf65-blocks' )
								),
								color(
									'textColor',
									__( 'Text', 'cf65-blocks' )
								),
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
