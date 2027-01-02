/**
 * Editor: ganzer Inhalt sichtbar (zum Bearbeiten); eine gestrichelte Linie
 * zeigt, wo die Kürzung auf der Website liegt. Der Button ist nur eine
 * Vorschau.
 */
import {
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import ColorPanel from '../../components/color-panel';
import InspectorTabs from '../../components/inspector-tabs';
import ResponsiveLength from '../../components/responsive-length';
import { PartTypographyPanel } from '../../components/text-style-panels';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';
import { CONTENT_CLASS, TOGGLE_CLASS } from './save';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;
const TEMPLATE = [ [ 'cf65/text' ], [ 'cf65/text' ] ];

const ALIGN_OPTIONS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{ label: __( 'Links', 'cf65-blocks' ), value: 'start' },
	{ label: __( 'Mitte', 'cf65-blocks' ), value: 'center' },
	{ label: __( 'Rechts', 'cf65-blocks' ), value: 'end' },
];

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { uniqueId } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const blockProps = useBlockProps( {
		className: `${ blockClassName( 'expand', uniqueId ) } is-editor${
			attributes.teaser ? ' is-teaser' : ''
		}`,
	} );
	const innerBlocksProps = useInnerBlocksProps(
		{ className: CONTENT_CLASS },
		{ template: TEMPLATE, templateLock: false }
	);
	const props = { attributes, setAttributes };

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<PanelBody
							title={ __( 'Mehr anzeigen', 'cf65-blocks' ) }
						>
							<ToggleControl
								__nextHasNoMarginBottom
								label={ __(
									'Erster Block ist der Kurztext',
									'cf65-blocks'
								) }
								help={ __(
									'Zugeklappt ist nur der erste Block sichtbar, aufgeklappt alle anderen.',
									'cf65-blocks'
								) }
								checked={ !! attributes.teaser }
								onChange={ ( next ) =>
									setAttributes( { teaser: next } )
								}
							/>
							{ ! attributes.teaser && (
								<ResponsiveLength
									{ ...props }
									attribute="collapsedHeight"
									label={ __(
										'Sichtbare Höhe (gekürzt)',
										'cf65-blocks'
									) }
								/>
							) }
							<TextControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __(
									'Text zum Aufklappen',
									'cf65-blocks'
								) }
								value={ attributes.moreLabel ?? '' }
								onChange={ ( next ) =>
									setAttributes( { moreLabel: next } )
								}
							/>
							<ToggleControl
								__nextHasNoMarginBottom
								label={ __(
									'Wieder zuklappen erlauben',
									'cf65-blocks'
								) }
								checked={ !! attributes.showLess }
								onChange={ ( next ) =>
									setAttributes( { showLess: next } )
								}
							/>
							{ attributes.showLess && (
								<TextControl
									__nextHasNoMarginBottom
									__next40pxDefaultSize
									label={ __(
										'Text zum Zuklappen',
										'cf65-blocks'
									) }
									value={ attributes.lessLabel ?? '' }
									onChange={ ( next ) =>
										setAttributes( { lessLabel: next } )
									}
								/>
							) }
							<SelectControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __(
									'Ausrichtung des Buttons',
									'cf65-blocks'
								) }
								value={ attributes.buttonAlign ?? '' }
								options={ ALIGN_OPTIONS }
								onChange={ ( next ) =>
									setAttributes( {
										buttonAlign: next || undefined,
									} )
								}
							/>
						</PanelBody>
					}
					style={
						<>
							<PartTypographyPanel
								{ ...props }
								title={ __( 'Button', 'cf65-blocks' ) }
								part="button"
							/>
							<ColorPanel
								title={ __( 'Farben', 'cf65-blocks' ) }
								colorSettings={ [
									{
										label: __( 'Button', 'cf65-blocks' ),
										value: attributes.buttonColor,
										onChange: ( next ) =>
											setAttributes( {
												buttonColor: next,
											} ),
										hover: {
											value: attributes.buttonHoverColor,
											onChange: ( next ) =>
												setAttributes( {
													buttonHoverColor: next,
												} ),
										},
									},
									{
										label: __( 'Text', 'cf65-blocks' ),
										value: attributes.textColor,
										onChange: ( next ) =>
											setAttributes( {
												textColor: next,
											} ),
									},
								] }
							/>
						</>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<div { ...blockProps }>
				<div { ...innerBlocksProps } />
				<span className={ TOGGLE_CLASS } aria-hidden="true">
					{ attributes.moreLabel ||
						__( 'Mehr anzeigen', 'cf65-blocks' ) }
				</span>
			</div>
		</>
	);
}
