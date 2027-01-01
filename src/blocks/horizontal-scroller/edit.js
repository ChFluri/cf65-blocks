/**
 * Editor: die Innenblöcke in derselben waagrechten Spur wie im Frontend.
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

import { BorderShadowPanel, CornersControl } from '../../components/box-panels';
import ChoiceControl from '../../components/choice-control';
import ColorPanel, { ColorField } from '../../components/color-panel';
import {
	horizontalIcons,
	spreadIcons,
	verticalIcons,
} from '../../components/control-icons';
import InspectorTabs from '../../components/inspector-tabs';
import LengthControl from '../../components/length-control';
import ResponsiveLength from '../../components/responsive-length';
import ResponsiveSelect from '../../components/responsive-select';
import { withPanels } from '../../extensions/panels/definitions';
import { useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';
import { runtimeClasses } from './runtime';
import { scrollerClassName, TRACK_CLASS } from './save';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;
const TEMPLATE = [ 1, 2, 3, 4 ].map( () => [ 'cf65/card' ] );

const SNAP_OPTIONS = [
	{ label: __( 'Am Anfang', 'cf65-blocks' ), value: '' },
	{ label: __( 'In der Mitte', 'cf65-blocks' ), value: 'center' },
	{ label: __( 'Frei (kein Einrasten)', 'cf65-blocks' ), value: 'none' },
];

const SCROLLBAR_OPTIONS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{ label: __( 'Schmal', 'cf65-blocks' ), value: 'thin' },
	{ label: __( 'Ausgeblendet', 'cf65-blocks' ), value: 'none' },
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
		label: __( 'Gleiche Höhe', 'cf65-blocks' ),
		value: 'stretch',
		icon: verticalIcons.stretch,
	},
];

const ARROW_POSITIONS = [
	{ label: __( 'Unter dem Inhalt', 'cf65-blocks' ), value: '' },
	{ label: __( 'Über dem Inhalt', 'cf65-blocks' ), value: 'top' },
	{ label: __( 'Links und rechts', 'cf65-blocks' ), value: 'sides' },
];

const ARROW_ALIGNS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{
		label: __( 'Links', 'cf65-blocks' ),
		value: 'flex-start',
		icon: horizontalIcons.start,
	},
	{
		label: __( 'Zentriert', 'cf65-blocks' ),
		value: 'center',
		icon: horizontalIcons.center,
	},
	{
		label: __( 'Rechts', 'cf65-blocks' ),
		value: 'flex-end',
		icon: horizontalIcons.end,
	},
	{
		label: __( 'Aussen', 'cf65-blocks' ),
		value: 'space-between',
		icon: spreadIcons[ 'space-between' ].horizontal,
	},
];

const STEP_OPTIONS = [
	{ label: __( 'Fast ganze Breite', 'cf65-blocks' ), value: '' },
	{ label: __( 'Ein Element', 'cf65-blocks' ), value: 'item' },
];

/** Vorschau der Pfeile, im Frontend setzt sie der Server. */
function Arrows() {
	return (
		<div className="cf65-scroller__arrows" aria-hidden="true">
			{ [ 'prev', 'next' ].map( ( direction ) => (
				<span
					key={ direction }
					className={ `cf65-scroller__arrow is-${ direction }` }
				>
					<svg viewBox="0 0 24 24" focusable="false">
						<path
							d="m9 5 7 7-7 7"
							fill="none"
							stroke="currentColor"
							strokeWidth="2"
							strokeLinecap="round"
							strokeLinejoin="round"
						/>
					</svg>
				</span>
			) ) }
		</div>
	);
}

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { uniqueId } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const blockProps = useBlockProps( {
		className: [
			scrollerClassName( attributes ),
			...runtimeClasses( attributes ),
		].join( ' ' ),
	} );
	const innerBlocksProps = useInnerBlocksProps(
		{ className: TRACK_CLASS },
		{ template: TEMPLATE, orientation: 'horizontal' }
	);
	const props = { attributes, setAttributes };

	const { showArrows, scrollbar } = attributes;
	const set = ( attribute ) => ( next ) =>
		setAttributes( { [ attribute ]: next || undefined } );
	const color = ( attribute, label, hover = true ) => ( {
		label,
		value: attributes[ attribute ],
		onChange: set( attribute ),
		...( hover && {
			hover: {
				value: attributes[ `${ attribute }Hover` ],
				onChange: set( `${ attribute }Hover` ),
			},
		} ),
	} );
	const toggle = ( attribute, label, help ) => (
		<ToggleControl
			__nextHasNoMarginBottom
			label={ label }
			help={ help }
			checked={ !! attributes[ attribute ] }
			onChange={ ( next ) => setAttributes( { [ attribute ]: next } ) }
		/>
	);
	const select = ( attribute, label, options, help ) => (
		<SelectControl
			__nextHasNoMarginBottom
			__next40pxDefaultSize
			label={ label }
			help={ help }
			value={ attributes[ attribute ] ?? '' }
			options={ options }
			onChange={ set( attribute ) }
		/>
	);

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<>
							<PanelBody
								title={ __( 'Scroller', 'cf65-blocks' ) }
							>
								<TextControl
									__nextHasNoMarginBottom
									__next40pxDefaultSize
									label={ __( 'Bezeichnung', 'cf65-blocks' ) }
									help={ __(
										'Für Screenreader, z. B. „Neue Produkte“.',
										'cf65-blocks'
									) }
									value={ attributes.label ?? '' }
									onChange={ ( next ) =>
										setAttributes( { label: next } )
									}
								/>
								<ResponsiveLength
									{ ...props }
									attribute="itemWidth"
									label={ __(
										'Breite je Element',
										'cf65-blocks'
									) }
								/>
								<ResponsiveLength
									{ ...props }
									attribute="gap"
									label={ __( 'Abstand', 'cf65-blocks' ) }
								/>
								<ResponsiveLength
									{ ...props }
									attribute="trackHeight"
									label={ __( 'Höhe', 'cf65-blocks' ) }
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
								<ResponsiveLength
									{ ...props }
									attribute="startOffset"
									label={ __(
										'Einzug am Anfang',
										'cf65-blocks'
									) }
								/>
							</PanelBody>
							<PanelBody
								title={ __(
									'Bedienung & Pfeile',
									'cf65-blocks'
								) }
							>
								{ select(
									'snap',
									__( 'Einrasten', 'cf65-blocks' ),
									SNAP_OPTIONS
								) }
								{ attributes.snap !== 'none' && (
									<ToggleControl
										__nextHasNoMarginBottom
										label={ __(
											'Immer einrasten',
											'cf65-blocks'
										) }
										help={ __(
											'Sonst nur, wenn ein Element schon fast an seinem Platz ist.',
											'cf65-blocks'
										) }
										checked={
											attributes.snapType === 'mandatory'
										}
										onChange={ ( next ) =>
											setAttributes( {
												snapType: next
													? 'mandatory'
													: undefined,
											} )
										}
									/>
								) }
								{ toggle(
									'dragScroll',
									__( 'Mit der Maus ziehen', 'cf65-blocks' ),
									__(
										'Auf Handy und Tablet geht Wischen immer. Text lässt sich dann mit der Maus nicht mehr markieren.',
										'cf65-blocks'
									)
								) }
								{ toggle(
									'showArrows',
									__( 'Pfeile', 'cf65-blocks' ),
									__(
										'Erscheinen nur, wenn der Inhalt breiter ist als der Bereich.',
										'cf65-blocks'
									)
								) }
								{ showArrows && (
									<>
										{ select(
											'arrowPosition',
											__(
												'Lage der Pfeile',
												'cf65-blocks'
											),
											ARROW_POSITIONS
										) }
										{ attributes.arrowPosition !==
											'sides' && (
											<ResponsiveSelect
												{ ...props }
												attribute="arrowAlign"
												label={ __(
													'Ausrichtung der Pfeile',
													'cf65-blocks'
												) }
												options={ ARROW_ALIGNS }
											/>
										) }
										{ select(
											'arrowStep',
											__(
												'Ein Klick scrollt um',
												'cf65-blocks'
											),
											STEP_OPTIONS
										) }
									</>
								) }
							</PanelBody>
						</>
					}
					style={
						<>
							<ColorPanel
								title={ __( 'Farben', 'cf65-blocks' ) }
								colorSettings={ [
									color(
										'arrowColor',
										__( 'Pfeile', 'cf65-blocks' )
									),
									color(
										'arrowBackground',
										__(
											'Pfeile, Hintergrund',
											'cf65-blocks'
										)
									),
									color(
										'textColor',
										__( 'Text', 'cf65-blocks' ),
										false
									),
								] }
							/>
							<PanelBody
								title={ __( 'Scrollbalken', 'cf65-blocks' ) }
								initialOpen={ false }
							>
								<ChoiceControl
									label={ __(
										'Scrollbalken',
										'cf65-blocks'
									) }
									value={ scrollbar }
									options={ SCROLLBAR_OPTIONS }
									onChange={ set( 'scrollbar' ) }
								/>
								{ scrollbar === 'none' && ! showArrows && (
									<p className="components-base-control__help">
										{ __(
											'Ohne Scrollbalken und ohne Pfeile ist kaum zu erkennen, dass der Bereich scrollt.',
											'cf65-blocks'
										) }
									</p>
								) }
								{ scrollbar !== 'none' && (
									<>
										<ColorField
											{ ...color(
												'scrollbarColor',
												__( 'Balken', 'cf65-blocks' )
											) }
										/>
										<ColorField
											{ ...color(
												'scrollbarTrackColor',
												__( 'Schiene', 'cf65-blocks' ),
												false
											) }
										/>
										<LengthControl
											label={ __(
												'Höhe des Balkens',
												'cf65-blocks'
											) }
											value={ attributes.scrollbarSize }
											onChange={ set( 'scrollbarSize' ) }
											units={ [ 'px' ] }
											maxPx={ 25 }
										/>
										<LengthControl
											label={ __(
												'Rundung des Balkens',
												'cf65-blocks'
											) }
											value={ attributes.scrollbarRadius }
											onChange={ set(
												'scrollbarRadius'
											) }
											maxPx={ 15 }
										/>
										<p className="components-base-control__help">
											{ __(
												'Firefox übernimmt nur die Farben, Handys zeigen ihren eigenen Balken.',
												'cf65-blocks'
											) }
										</p>
									</>
								) }
							</PanelBody>
							{ showArrows && (
								<>
									<PanelBody
										title={ __( 'Pfeile', 'cf65-blocks' ) }
										initialOpen={ false }
									>
										<ResponsiveLength
											{ ...props }
											attribute="arrowSize"
											label={ __(
												'Grösse',
												'cf65-blocks'
											) }
										/>
										<ResponsiveLength
											{ ...props }
											attribute="arrowIconSize"
											label={ __(
												'Icon-Grösse',
												'cf65-blocks'
											) }
										/>
										<CornersControl
											{ ...props }
											attribute="arrowRadius"
										/>
									</PanelBody>
									<BorderShadowPanel
										{ ...props }
										prefix="arrow"
										title={ __(
											'Rahmen & Schatten der Pfeile',
											'cf65-blocks'
										) }
									/>
								</>
							) }
						</>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<div { ...blockProps }>
				<div { ...innerBlocksProps } />
				{ showArrows && <Arrows /> }
			</div>
		</>
	);
}
