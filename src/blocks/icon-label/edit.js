import {
	InspectorControls,
	RichText,
	useBlockProps,
} from '@wordpress/block-editor';
import { PanelBody } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import { BorderShadowPanel, CornersControl } from '../../components/box-panels';
import {
	horizontalIcons,
	sideIcons,
	verticalIcons,
} from '../../components/control-icons';
import IconEffects from '../../components/icon-effects';
import InspectorTabs from '../../components/inspector-tabs';
import LinkPanel from '../../components/link-panel';
import ResponsiveLength from '../../components/responsive-length';
import ResponsiveSelect from '../../components/responsive-select';
import { sideList } from '../../components/side-list';
import SidesControl from '../../components/sides-control';
import { TextStylePanels } from '../../components/text-style-panels';
import UpgradedLength from '../../components/upgraded-length';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import IconPicker from '../../icons/icon-picker';
import { IconSlot } from '../../icons/library';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';
import { TEXT_CLASS } from './save';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;

const JUSTIFY_OPTIONS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{
		label: __( 'Links', 'cf65-blocks' ),
		value: 'flex-start',
		icon: horizontalIcons.start,
	},
	{
		label: __( 'Mitte', 'cf65-blocks' ),
		value: 'center',
		icon: horizontalIcons.center,
	},
	{
		label: __( 'Rechts', 'cf65-blocks' ),
		value: 'flex-end',
		icon: horizontalIcons.end,
	},
];

const ALIGN_OPTIONS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{
		label: __( 'Oben', 'cf65-blocks' ),
		value: 'flex-start',
		icon: verticalIcons.start,
	},
	{
		label: __( 'Mitte', 'cf65-blocks' ),
		value: 'center',
		icon: verticalIcons.center,
	},
	{
		label: __( 'Unten', 'cf65-blocks' ),
		value: 'flex-end',
		icon: verticalIcons.end,
	},
];

const POSITION_OPTIONS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{
		label: __( 'Vor dem Text', 'cf65-blocks' ),
		value: '0',
		icon: sideIcons.left,
	},
	{
		label: __( 'Nach dem Text', 'cf65-blocks' ),
		value: '1',
		icon: sideIcons.right,
	},
];

// Der gemeinsame Wert ist beim Icon-Block Text statt Objekt; hier ebenso.
const SHAPE_PADDING = [ { attribute: 'shapePadding', plain: true } ];
const SHAPE_PADDING_SIDES = sideList( 'shapePadding', 'shapePadding' );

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
		className: blockClassName( 'icon-label', uniqueId ),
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
								<ResponsiveSelect
									{ ...props }
									attribute="iconPosition"
									label={ __(
										'Icon-Position',
										'cf65-blocks'
									) }
									options={ POSITION_OPTIONS }
								/>
								<ResponsiveSelect
									{ ...props }
									attribute="justify"
									label={ __( 'Ausrichtung', 'cf65-blocks' ) }
									options={ JUSTIFY_OPTIONS }
								/>
								<ResponsiveSelect
									{ ...props }
									attribute="alignItems"
									label={ __(
										'Ausrichtung senkrecht',
										'cf65-blocks'
									) }
									options={ ALIGN_OPTIONS }
								/>
								<UpgradedLength
									{ ...props }
									attribute="gapResponsive"
									legacy="gap"
									label={ __(
										'Abstand Icon – Text',
										'cf65-blocks'
									) }
								/>
							</PanelBody>
							<LinkPanel
								{ ...props }
								postType={ context?.postType }
								labelAttribute="linkLabel"
								help={ __(
									'Icon und Text werden zusammen anklickbar. Links im Text behalten ihr eigenes Ziel.',
									'cf65-blocks'
								) }
							/>
						</>
					}
					style={
						<>
							<PanelBody title={ __( 'Icon', 'cf65-blocks' ) }>
								<ResponsiveLength
									{ ...props }
									attribute="iconSize"
									label={ __( 'Icon-Grösse', 'cf65-blocks' ) }
								/>
								<IconEffects { ...props } />
							</PanelBody>
							<TextStylePanels
								{ ...props }
								extraColors={ [
									{
										label: __( 'Icon', 'cf65-blocks' ),
										value: attributes.iconColor,
										onChange: ( next ) =>
											setAttributes( {
												iconColor: next,
											} ),
										hover: {
											value: attributes.iconColorHover,
											onChange: ( next ) =>
												setAttributes( {
													iconColorHover: next,
												} ),
										},
									},
									{
										label: __(
											'Form hinter dem Icon',
											'cf65-blocks'
										),
										value: attributes.shapeColor,
										onChange: ( next ) =>
											setAttributes( {
												shapeColor: next,
											} ),
										hover: {
											value: attributes.shapeColorHover,
											onChange: ( next ) =>
												setAttributes( {
													shapeColorHover: next,
												} ),
										},
									},
								] }
							/>
							<PanelBody
								title={ __(
									'Form hinter dem Icon',
									'cf65-blocks'
								) }
								initialOpen={ false }
							>
								<SidesControl
									{ ...props }
									label={ __(
										'Innenabstand',
										'cf65-blocks'
									) }
									shared={ SHAPE_PADDING }
									sides={ SHAPE_PADDING_SIDES }
								/>
								<CornersControl
									{ ...props }
									attribute="shapeRadius"
								/>
							</PanelBody>
							<BorderShadowPanel
								{ ...props }
								prefix="shape"
								title={ __(
									'Rahmen & Schatten der Form',
									'cf65-blocks'
								) }
							/>
						</>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<div { ...blockProps }>
				<IconSlot name={ icon } edit />
				<RichText
					identifier="content"
					tagName="span"
					className={ TEXT_CLASS }
					value={ content }
					onChange={ ( next ) => setAttributes( { content: next } ) }
					placeholder={ __( 'Text eingeben …', 'cf65-blocks' ) }
				/>
			</div>
		</>
	);
}
