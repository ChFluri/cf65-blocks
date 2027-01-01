/**
 * Editor: Balken mit dem eingestellten Wert (ohne Animation); die
 * Bezeichnung wird direkt bearbeitet.
 */
import {
	InspectorControls,
	RichText,
	useBlockProps,
} from '@wordpress/block-editor';
import { PanelBody } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import ColorPanel from '../../components/color-panel';
import GradientFields from '../../components/gradient-fields';
import InspectorTabs from '../../components/inspector-tabs';
import LengthControl from '../../components/length-control';
import {
	clampProgress,
	progressText,
	ProgressControls,
} from '../../components/progress';
import ResponsiveLength from '../../components/responsive-length';
import { PartTypographyPanel } from '../../components/text-style-panels';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';
import {
	FILL_CLASS,
	HEADER_CLASS,
	LABEL_CLASS,
	TRACK_CLASS,
	valueClassName,
} from './save';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { uniqueId, label, value, showValue } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const blockProps = useBlockProps( {
		className: blockClassName( 'progress-bar', uniqueId ),
		style: { '--cf65-progress': String( clampProgress( value ) ) },
	} );
	const props = { attributes, setAttributes };

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<PanelBody
							title={ __( 'Fortschrittsbalken', 'cf65-blocks' ) }
						>
							<ProgressControls { ...props } />
							<ResponsiveLength
								{ ...props }
								attribute="gap"
								label={ __(
									'Abstand Text – Balken',
									'cf65-blocks'
								) }
							/>
						</PanelBody>
					}
					style={
						<>
							<PanelBody title={ __( 'Balken', 'cf65-blocks' ) }>
								<ResponsiveLength
									{ ...props }
									attribute="barHeight"
									label={ __( 'Höhe', 'cf65-blocks' ) }
								/>
								<LengthControl
									label={ __( 'Eckenradius', 'cf65-blocks' ) }
									value={ attributes.barRadius }
									onChange={ ( next ) =>
										setAttributes( { barRadius: next } )
									}
								/>
							</PanelBody>
							<PartTypographyPanel
								{ ...props }
								title={ __( 'Bezeichnung', 'cf65-blocks' ) }
								part="label"
							/>
							<PartTypographyPanel
								{ ...props }
								title={ __( 'Prozentzahl', 'cf65-blocks' ) }
								part="value"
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
											'Hintergrund des Balkens',
											'cf65-blocks'
										),
										value: attributes.trackColor,
										onChange: ( next ) =>
											setAttributes( {
												trackColor: next,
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
								] }
							>
								<GradientFields
									{ ...props }
									label={ __(
										'Zweite Füllfarbe (Verlauf)',
										'cf65-blocks'
									) }
									colorAttribute="fillColor2"
									angleAttribute="fillAngle"
								/>
							</ColorPanel>
						</>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<div { ...blockProps }>
				<div className={ HEADER_CLASS }>
					<RichText
						identifier="label"
						tagName="span"
						className={ LABEL_CLASS }
						value={ label }
						allowedFormats={ [
							'core/bold',
							'core/italic',
							'cf65/dynamic',
						] }
						onChange={ ( next ) =>
							setAttributes( { label: next } )
						}
						placeholder={ __( 'Bezeichnung', 'cf65-blocks' ) }
					/>
					<span className={ valueClassName( showValue ) }>
						{ progressText( value ) }
					</span>
				</div>
				<div className={ TRACK_CLASS } aria-hidden="true">
					<div className={ FILL_CLASS } />
				</div>
			</div>
		</>
	);
}
