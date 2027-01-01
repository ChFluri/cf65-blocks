/**
 * Editor: Kreis mit dem eingestellten Wert (ohne Animation); die
 * Bezeichnung wird direkt bearbeitet.
 */
import {
	InspectorControls,
	RichText,
	useBlockProps,
} from '@wordpress/block-editor';
import { PanelBody, RangeControl, SelectControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import ColorPanel from '../../components/color-panel';
import InspectorTabs from '../../components/inspector-tabs';
import { clampProgress, ProgressControls } from '../../components/progress';
import ResponsiveLength from '../../components/responsive-length';
import { PartTypographyPanel } from '../../components/text-style-panels';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';
import { Graphic, LABEL_CLASS, safeThickness } from './save';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;

const ALIGN_OPTIONS = [
	{ label: __( 'Mitte', 'cf65-blocks' ), value: '' },
	{ label: __( 'Links', 'cf65-blocks' ), value: 'start' },
	{ label: __( 'Rechts', 'cf65-blocks' ), value: 'end' },
];

const LINECAP_OPTIONS = [
	{ label: __( 'Abgerundet', 'cf65-blocks' ), value: '' },
	{ label: __( 'Gerade', 'cf65-blocks' ), value: 'butt' },
];

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { uniqueId, label, value, thickness, showValue } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const blockProps = useBlockProps( {
		className: blockClassName( 'progress-circle', uniqueId ),
		style: { '--cf65-progress': String( clampProgress( value ) ) },
	} );
	const props = { attributes, setAttributes };

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<PanelBody
							title={ __( 'Fortschrittskreis', 'cf65-blocks' ) }
						>
							<ProgressControls { ...props } />
							<SelectControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __( 'Ausrichtung', 'cf65-blocks' ) }
								value={ attributes.align ?? '' }
								options={ ALIGN_OPTIONS }
								onChange={ ( next ) =>
									setAttributes( {
										align: next || undefined,
									} )
								}
							/>
							<ResponsiveLength
								{ ...props }
								attribute="gap"
								label={ __(
									'Abstand Kreis – Bezeichnung',
									'cf65-blocks'
								) }
							/>
						</PanelBody>
					}
					style={
						<>
							<PanelBody title={ __( 'Kreis', 'cf65-blocks' ) }>
								<ResponsiveLength
									{ ...props }
									attribute="size"
									label={ __( 'Grösse', 'cf65-blocks' ) }
								/>
								<RangeControl
									__nextHasNoMarginBottom
									__next40pxDefaultSize
									label={ __(
										'Linienstärke',
										'cf65-blocks'
									) }
									min={ 1 }
									max={ 25 }
									value={ safeThickness( thickness ) }
									onChange={ ( next ) =>
										setAttributes( {
											thickness: safeThickness( next ),
										} )
									}
								/>
								<SelectControl
									__nextHasNoMarginBottom
									__next40pxDefaultSize
									label={ __( 'Linienende', 'cf65-blocks' ) }
									value={ attributes.linecap ?? '' }
									options={ LINECAP_OPTIONS }
									onChange={ ( next ) =>
										setAttributes( {
											linecap: next || undefined,
										} )
									}
								/>
							</PanelBody>
							<PartTypographyPanel
								{ ...props }
								title={ __( 'Prozentzahl', 'cf65-blocks' ) }
								part="value"
								lineHeight={ 1 }
							/>
							<PartTypographyPanel
								{ ...props }
								title={ __( 'Bezeichnung', 'cf65-blocks' ) }
								part="label"
							/>
							<ColorPanel
								title={ __( 'Farben', 'cf65-blocks' ) }
								colorSettings={ [
									{
										label: __( 'Füllung', 'cf65-blocks' ),
										value: attributes.fillColor,
										onChange: ( next ) =>
											setAttributes( {
												fillColor: next,
											} ),
									},
									{
										label: __(
											'Hintergrund des Kreises',
											'cf65-blocks'
										),
										value: attributes.trackColor,
										onChange: ( next ) =>
											setAttributes( {
												trackColor: next,
											} ),
									},
									{
										label: __(
											'Prozentzahl',
											'cf65-blocks'
										),
										value: attributes.valueColor,
										onChange: ( next ) =>
											setAttributes( {
												valueColor: next,
											} ),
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
				<Graphic
					value={ value }
					thickness={ thickness }
					showValue={ showValue }
				/>
				<RichText
					identifier="label"
					tagName="p"
					className={ LABEL_CLASS }
					value={ label }
					allowedFormats={ [
						'core/bold',
						'core/italic',
						'cf65/dynamic',
					] }
					onChange={ ( next ) => setAttributes( { label: next } ) }
					placeholder={ __( 'Bezeichnung', 'cf65-blocks' ) }
				/>
			</div>
		</>
	);
}
