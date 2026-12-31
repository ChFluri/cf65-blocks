import { InspectorControls, useBlockProps } from '@wordpress/block-editor';
import { Notice, PanelBody, TextControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import {
	BorderShadowPanel,
	CornersControl,
	HoverEffectControl,
} from '../../components/box-panels';
import ColorPanel from '../../components/color-panel';
import GradientFields from '../../components/gradient-fields';
import IconEffects from '../../components/icon-effects';
import InspectorTabs from '../../components/inspector-tabs';
import LinkPanel from '../../components/link-panel';
import ResponsiveLength from '../../components/responsive-length';
import { sideList } from '../../components/side-list';
import SidesControl from '../../components/sides-control';
import { AlignmentPanel } from '../../components/text-style-panels';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import IconPicker from '../../icons/icon-picker';
import { IconSlot } from '../../icons/library';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';
import { LINK_CLASS } from './save';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;

// Der gemeinsame Wert ist älter und gilt für alle Geräte (Text statt Objekt).
const PADDING = [ { attribute: 'padding', plain: true } ];
const PADDING_SIDES = sideList( 'padding', 'padding' );

export default function Edit( {
	attributes,
	setAttributes,
	clientId,
	context,
} ) {
	const { uniqueId, icon, label } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const blockProps = useBlockProps( {
		className: blockClassName( 'icon-button', uniqueId ),
	} );
	const props = { attributes, setAttributes };

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<>
							<PanelBody title={ __( 'Icon', 'cf65-blocks' ) }>
								<IconPicker
									label={ __( 'Icon', 'cf65-blocks' ) }
									value={ icon }
									onChange={ ( next ) =>
										setAttributes( { icon: next } )
									}
								/>
								<TextControl
									__nextHasNoMarginBottom
									__next40pxDefaultSize
									label={ __(
										'Beschriftung für Screenreader',
										'cf65-blocks'
									) }
									help={ __(
										'Beschreibt das Ziel, z. B. „Zum Kontaktformular“. Pflicht für Barrierefreiheit.',
										'cf65-blocks'
									) }
									value={ label ?? '' }
									onChange={ ( next ) =>
										setAttributes( { label: next } )
									}
								/>
								{ ! label?.trim() && (
									<Notice
										status="warning"
										isDismissible={ false }
									>
										{ __(
											'Ohne Beschriftung ist der Link für Screenreader nicht verständlich.',
											'cf65-blocks'
										) }
									</Notice>
								) }
							</PanelBody>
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
							<PanelBody
								title={ __( 'Grösse & Form', 'cf65-blocks' ) }
							>
								<ResponsiveLength
									{ ...props }
									attribute="size"
									label={ __( 'Icon-Grösse', 'cf65-blocks' ) }
								/>
								<SidesControl
									{ ...props }
									label={ __(
										'Innenabstand',
										'cf65-blocks'
									) }
									shared={ PADDING }
									sides={ PADDING_SIDES }
								/>
								<CornersControl { ...props } />
								<IconEffects { ...props } />
								<HoverEffectControl { ...props } />
							</PanelBody>
							<ColorPanel
								title={ __( 'Farben', 'cf65-blocks' ) }
								colorSettings={ [
									{
										label: __( 'Icon', 'cf65-blocks' ),
										value: attributes.color,
										onChange: ( next ) =>
											setAttributes( { color: next } ),
										hover: {
											value: attributes.colorHover,
											onChange: ( next ) =>
												setAttributes( {
													colorHover: next,
												} ),
										},
									},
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
							</ColorPanel>
							<BorderShadowPanel { ...props } />
						</>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<div { ...blockProps }>
				<span
					className={ LINK_CLASS }
					aria-label={ label || undefined }
				>
					<IconSlot name={ icon } edit />
				</span>
			</div>
		</>
	);
}
