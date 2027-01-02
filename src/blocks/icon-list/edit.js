import {
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { PanelBody, ToggleControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import ChoiceControl from '../../components/choice-control';
import { ColorField } from '../../components/color-panel';
import { horizontalIcons, verticalIcons } from '../../components/control-icons';
import IconEffects from '../../components/icon-effects';
import InspectorTabs from '../../components/inspector-tabs';
import ResponsiveLength from '../../components/responsive-length';
import ResponsiveSelect from '../../components/responsive-select';
import { TextStylePanels } from '../../components/text-style-panels';
import UpgradedLength from '../../components/upgraded-length';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import IconPicker from '../../icons/icon-picker';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;
const ALLOWED_BLOCKS = [ 'cf65/icon-list-item' ];
const TEMPLATE = [
	[ 'cf65/icon-list-item' ],
	[ 'cf65/icon-list-item' ],
	[ 'cf65/icon-list-item' ],
];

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
	{
		label: __( 'Grundlinie', 'cf65-blocks' ),
		value: 'baseline',
		icon: verticalIcons.baseline,
	},
];

const COLUMN_OPTIONS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	...[ '1', '2', '3', '4', '5', '6' ].map( ( value ) => ( {
		label: value,
		value,
	} ) ),
];

const NUMBER_OPTIONS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	...[
		[ 'decimal', '1, 2, 3' ],
		[ 'decimal-leading-zero', '01, 02, 03' ],
		[ 'lower-alpha', 'a, b, c' ],
		[ 'upper-alpha', 'A, B, C' ],
		[ 'lower-roman', 'i, ii, iii' ],
		[ 'upper-roman', 'I, II, III' ],
	].map( ( [ value, label ] ) => ( { label, value } ) ),
];

const DIVIDER_OPTIONS = [
	{ label: __( 'Keine', 'cf65-blocks' ), value: '' },
	{ label: __( 'Durchgezogen', 'cf65-blocks' ), value: 'solid' },
	{ label: __( 'Gestrichelt', 'cf65-blocks' ), value: 'dashed' },
	{ label: __( 'Gepunktet', 'cf65-blocks' ), value: 'dotted' },
	{ label: __( 'Doppelt', 'cf65-blocks' ), value: 'double' },
];

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { uniqueId } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const blockProps = useBlockProps( {
		className: blockClassName( 'icon-list', uniqueId ),
	} );
	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		allowedBlocks: ALLOWED_BLOCKS,
		template: TEMPLATE,
	} );
	const props = { attributes, setAttributes };
	const ordered = attributes.ordered === true;
	const List = ordered ? 'ol' : 'ul';
	const set = ( attribute ) => ( next ) =>
		setAttributes( { [ attribute ]: next === '' ? undefined : next } );

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<>
							<PanelBody title={ __( 'Liste', 'cf65-blocks' ) }>
								<ToggleControl
									__nextHasNoMarginBottom
									label={ __(
										'Nummerierte Liste',
										'cf65-blocks'
									) }
									help={ __(
										'Nummern statt Icons; Einträge mit eigenem Icon behalten es.',
										'cf65-blocks'
									) }
									checked={ ordered }
									onChange={ set( 'ordered' ) }
								/>
								{ ordered && (
									<ChoiceControl
										label={ __(
											'Nummerierung',
											'cf65-blocks'
										) }
										value={ attributes.numberStyle }
										options={ NUMBER_OPTIONS }
										onChange={ set( 'numberStyle' ) }
									/>
								) }
								{ ! ordered && (
									<IconPicker
										label={ __( 'Icon', 'cf65-blocks' ) }
										help={ __(
											'Gilt für alle Einträge ohne eigenes Icon.',
											'cf65-blocks'
										) }
										value={ attributes.icon }
										onChange={ ( next ) =>
											setAttributes( { icon: next } )
										}
									/>
								) }
								<ResponsiveLength
									{ ...props }
									attribute="gap"
									label={ __(
										'Abstand zwischen Einträgen',
										'cf65-blocks'
									) }
								/>
								<UpgradedLength
									{ ...props }
									attribute="iconGapResponsive"
									legacy="iconGap"
									label={ __(
										'Abstand Icon – Text',
										'cf65-blocks'
									) }
								/>
							</PanelBody>
							<PanelBody
								title={ __(
									'Spalten & Ausrichtung',
									'cf65-blocks'
								) }
								initialOpen={ false }
							>
								<ResponsiveSelect
									{ ...props }
									attribute="columns"
									label={ __( 'Spalten', 'cf65-blocks' ) }
									options={ COLUMN_OPTIONS }
								/>
								<ResponsiveLength
									{ ...props }
									attribute="columnGap"
									label={ __(
										'Abstand der Spalten',
										'cf65-blocks'
									) }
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
										'Icon senkrecht',
										'cf65-blocks'
									) }
									options={ ALIGN_OPTIONS }
								/>
								<ResponsiveLength
									{ ...props }
									attribute="iconOffset"
									label={ __(
										'Icon verschieben (senkrecht)',
										'cf65-blocks'
									) }
									negative
								/>
							</PanelBody>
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
								] }
							/>
							<PanelBody
								title={ __( 'Trennlinien', 'cf65-blocks' ) }
								initialOpen={ false }
							>
								<ChoiceControl
									label={ __(
										'Linie zwischen Einträgen',
										'cf65-blocks'
									) }
									value={ attributes.dividerStyle }
									options={ DIVIDER_OPTIONS }
									onChange={ set( 'dividerStyle' ) }
								/>
								{ attributes.dividerStyle && (
									<>
										<ResponsiveLength
											{ ...props }
											attribute="dividerWidth"
											label={ __(
												'Linienstärke',
												'cf65-blocks'
											) }
										/>
										<ColorField
											label={ __(
												'Linienfarbe',
												'cf65-blocks'
											) }
											value={ attributes.dividerColor }
											onChange={ set( 'dividerColor' ) }
										/>
									</>
								) }
							</PanelBody>
						</>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<List { ...innerBlocksProps } />
		</>
	);
}
