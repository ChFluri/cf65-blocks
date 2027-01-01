/**
 * Seitenleiste des Carousels.
 */
import {
	PanelBody,
	SelectControl,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import { BorderShadowPanel, CornersControl } from '../../components/box-panels';
import ChoiceControl from '../../components/choice-control';
import ColorPanel from '../../components/color-panel';
import {
	horizontalIcons,
	spreadIcons,
	verticalIcons,
} from '../../components/control-icons';
import HoverField from '../../components/hover-field';
import LengthControl from '../../components/length-control';
import NumberSlider from '../../components/number-slider';
import ResponsiveLength from '../../components/responsive-length';
import ResponsiveNumber from '../../components/responsive-number';
import ResponsiveSelect from '../../components/responsive-select';
import IconPicker from '../../icons/icon-picker';

const TRANSITIONS = [
	{ label: __( 'Gleiten', 'cf65-blocks' ), value: '' },
	{ label: __( 'Überblenden', 'cf65-blocks' ), value: 'fade' },
];

const ARROW_POSITIONS = [
	{ label: __( 'Unter dem Inhalt', 'cf65-blocks' ), value: '' },
	{ label: __( 'Über dem Inhalt', 'cf65-blocks' ), value: 'top' },
	{
		label: __( 'Seitlich auf dem Inhalt', 'cf65-blocks' ),
		value: 'sides',
	},
	{
		label: __( 'Seitlich neben dem Inhalt', 'cf65-blocks' ),
		value: 'outside',
	},
];

const ARROW_ALIGNS = [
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

const DOT_ALIGNS = [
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
];

const BAR_ALIGNS = [
	...DOT_ALIGNS,
	{
		label: __( 'Aussen', 'cf65-blocks' ),
		value: 'space-between',
		icon: spreadIcons[ 'space-between' ].horizontal,
	},
];

const DOT_STYLES = [
	{ label: __( 'Umriss', 'cf65-blocks' ), value: '' },
	{ label: __( 'Gefüllt', 'cf65-blocks' ), value: 'solid' },
];

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Object} Kurzformen: Setter und Bedienelemente nach Attribut.
 */
function fieldsOf( props ) {
	const { attributes, setAttributes } = props;
	const set = ( attribute ) => ( next ) =>
		setAttributes( { [ attribute ]: next || undefined } );
	return {
		set,
		toggle: ( attribute, label, help, fallback = false ) => (
			<ToggleControl
				__nextHasNoMarginBottom
				label={ label }
				help={ help }
				checked={ attributes[ attribute ] ?? fallback }
				onChange={ ( next ) =>
					setAttributes( { [ attribute ]: next } )
				}
			/>
		),
		select: ( attribute, label, options ) => (
			<SelectControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ label }
				value={ attributes[ attribute ] ?? '' }
				options={ options }
				onChange={ set( attribute ) }
			/>
		),
		size: ( attribute, label, maxPx ) => (
			<LengthControl
				label={ label }
				value={ attributes[ attribute ] }
				onChange={ set( attribute ) }
				maxPx={ maxPx }
			/>
		),
	};
}

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panels im Tab Layout.
 */
export function LayoutPanels( props ) {
	const { attributes, setAttributes } = props;
	const { set, toggle, select } = fieldsOf( props );
	const { autoplay, arrowPosition } = attributes;
	const isFade = attributes.transition === 'fade';
	const arrows = attributes.showArrows !== false;
	const dots = attributes.showDots !== false;
	const beside = arrows && [ 'sides', 'outside' ].includes( arrowPosition );
	return (
		<>
			<PanelBody title={ __( 'Carousel', 'cf65-blocks' ) }>
				<TextControl
					__nextHasNoMarginBottom
					__next40pxDefaultSize
					label={ __( 'Bezeichnung', 'cf65-blocks' ) }
					help={ __(
						'Für Screenreader, z. B. „Kundenstimmen“. Leer: „Carousel“.',
						'cf65-blocks'
					) }
					value={ attributes.label ?? '' }
					onChange={ ( next ) => setAttributes( { label: next } ) }
				/>
				<ChoiceControl
					label={ __( 'Übergang', 'cf65-blocks' ) }
					value={ attributes.transition }
					options={ TRANSITIONS }
					onChange={ set( 'transition' ) }
				/>
				{ isFade ? (
					<NumberSlider
						label={ __(
							'Dauer der Überblendung (Sekunden)',
							'cf65-blocks'
						) }
						value={ attributes.transitionDuration }
						onChange={ set( 'transitionDuration' ) }
						fallback={ 0.3 }
						min={ 0.1 }
						max={ 3 }
						step={ 0.1 }
					/>
				) : (
					<>
						<ResponsiveNumber
							{ ...props }
							attribute="slidesToShow"
							label={ __(
								'Folien nebeneinander',
								'cf65-blocks'
							) }
							fallback={ 1 }
							min={ 1 }
							max={ 8 }
							step={ 1 }
						/>
						<ResponsiveLength
							{ ...props }
							attribute="gap"
							label={ __(
								'Abstand zwischen Folien',
								'cf65-blocks'
							) }
						/>
					</>
				) }
				<ResponsiveLength
					{ ...props }
					attribute="minHeight"
					label={ __( 'Mindesthöhe der Folien', 'cf65-blocks' ) }
				/>
			</PanelBody>
			<PanelBody
				title={ __( 'Ablauf', 'cf65-blocks' ) }
				initialOpen={ false }
			>
				{ toggle(
					'autoplay',
					__( 'Automatisch wechseln', 'cf65-blocks' ),
					__(
						'Hält an, solange die Maus darüber ist, und hat immer einen Pause-Knopf. Wer im Gerät weniger Bewegung wünscht, startet den Wechsel selbst.',
						'cf65-blocks'
					)
				) }
				{ autoplay ? (
					<NumberSlider
						label={ __( 'Sekunden pro Folie', 'cf65-blocks' ) }
						value={ attributes.autoplaySpeed }
						onChange={ set( 'autoplaySpeed' ) }
						fallback={ 4 }
						min={ 1 }
						max={ 20 }
						step={ 0.5 }
					/>
				) : (
					toggle(
						'loop',
						__( 'Endlos', 'cf65-blocks' ),
						__(
							'Nach der letzten Folie folgt wieder die erste.',
							'cf65-blocks'
						)
					)
				) }
				{ toggle(
					'dragScroll',
					__( 'Mit der Maus ziehen', 'cf65-blocks' ),
					__(
						'Auf Handy und Tablet geht Wischen immer. Text lässt sich dann mit der Maus nicht mehr markieren.',
						'cf65-blocks'
					)
				) }
			</PanelBody>
			<PanelBody
				title={ __( 'Pfeile & Punkte', 'cf65-blocks' ) }
				initialOpen={ false }
			>
				{ toggle(
					'showArrows',
					__( 'Pfeile', 'cf65-blocks' ),
					undefined,
					true
				) }
				{ arrows && (
					<>
						{ select(
							'arrowPosition',
							__( 'Lage der Pfeile', 'cf65-blocks' ),
							ARROW_POSITIONS
						) }
						{ beside && (
							<>
								<ResponsiveSelect
									{ ...props }
									attribute="arrowAlign"
									label={ __(
										'Höhe der Pfeile',
										'cf65-blocks'
									) }
									options={ ARROW_ALIGNS }
								/>
								<ResponsiveLength
									{ ...props }
									attribute="arrowOffset"
									label={ __(
										'Abstand der Pfeile',
										'cf65-blocks'
									) }
								/>
							</>
						) }
						{ toggle(
							'hideArrowsMobile',
							__(
								'Pfeile auf dem Handy ausblenden',
								'cf65-blocks'
							)
						) }
					</>
				) }
				{ toggle(
					'showDots',
					__( 'Punkte', 'cf65-blocks' ),
					undefined,
					true
				) }
				{ dots &&
					toggle(
						'hideDotsMobile',
						__( 'Punkte auf dem Handy ausblenden', 'cf65-blocks' )
					) }
				{ ( arrows || dots || autoplay ) && (
					<>
						{ toggle(
							'controlsOverlay',
							beside
								? __( 'Punkte auf dem Inhalt', 'cf65-blocks' )
								: __(
										'Bedienung auf dem Inhalt',
										'cf65-blocks'
									)
						) }
						<ResponsiveSelect
							{ ...props }
							attribute="controlsAlign"
							label={ __( 'Ausrichtung', 'cf65-blocks' ) }
							options={
								beside || ! arrows ? DOT_ALIGNS : BAR_ALIGNS
							}
						/>
						<ResponsiveLength
							{ ...props }
							attribute="controlsOffset"
							label={ __( 'Abstand zum Inhalt', 'cf65-blocks' ) }
						/>
					</>
				) }
			</PanelBody>
		</>
	);
}

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panels im Tab Style.
 */
export function StylePanels( props ) {
	const { attributes } = props;
	const { set, select, size } = fieldsOf( props );
	const arrows = attributes.showArrows !== false;
	const dots = attributes.showDots !== false;
	const color = ( attribute, label, hover = false ) => ( {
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
	return (
		<>
			<ColorPanel
				title={ __( 'Farben', 'cf65-blocks' ) }
				colorSettings={ [
					color( 'arrowColor', __( 'Pfeile', 'cf65-blocks' ), true ),
					color(
						'arrowBackground',
						__( 'Pfeile, Hintergrund', 'cf65-blocks' ),
						true
					),
					color( 'dotColor', __( 'Punkte', 'cf65-blocks' ), true ),
					color(
						'dotActiveColor',
						__( 'Aktiver Punkt', 'cf65-blocks' )
					),
					color( 'textColor', __( 'Text', 'cf65-blocks' ) ),
				] }
			/>
			{ arrows && (
				<>
					<PanelBody
						title={ __( 'Pfeile', 'cf65-blocks' ) }
						initialOpen={ false }
					>
						<IconPicker
							label={ __( 'Eigenes Icon', 'cf65-blocks' ) }
							help={ __(
								'Ein Icon, das nach rechts zeigt; für „zurück“ wird es gespiegelt.',
								'cf65-blocks'
							) }
							allowReset
							value={ attributes.arrowIcon }
							onChange={ set( 'arrowIcon' ) }
						/>
						<ResponsiveLength
							{ ...props }
							attribute="arrowSize"
							label={ __( 'Grösse', 'cf65-blocks' ) }
						/>
						<ResponsiveLength
							{ ...props }
							attribute="arrowIconSize"
							label={ __( 'Icon-Grösse', 'cf65-blocks' ) }
						/>
						<CornersControl { ...props } attribute="arrowRadius" />
						<HoverField { ...props } attribute="arrowOpacity">
							{ ( { value, onChange, inherited, tools } ) => (
								<NumberSlider
									label={ __( 'Deckkraft', 'cf65-blocks' ) }
									value={ value }
									onChange={ onChange }
									fallback={ Number( inherited ?? 1 ) }
									min={ 0 }
									max={ 1 }
									step={ 0.05 }
									tools={ tools }
								/>
							) }
						</HoverField>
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
			{ dots && (
				<PanelBody
					title={ __( 'Punkte', 'cf65-blocks' ) }
					initialOpen={ false }
				>
					{ select(
						'dotStyle',
						__( 'Darstellung', 'cf65-blocks' ),
						DOT_STYLES
					) }
					{ size( 'dotSize', __( 'Grösse', 'cf65-blocks' ), 40 ) }
					{ size(
						'dotGap',
						__( 'Abstand der Punkte', 'cf65-blocks' ),
						60
					) }
					<p className="components-base-control__help">
						{ __(
							'Jeder Punkt behält mindestens 24 px Klickfläche.',
							'cf65-blocks'
						) }
					</p>
					{ size(
						'dotActiveWidth',
						__( 'Breite des aktiven Punkts', 'cf65-blocks' ),
						80
					) }
					{ size(
						'dotActiveHeight',
						__( 'Höhe des aktiven Punkts', 'cf65-blocks' ),
						40
					) }
					{ size(
						'dotRadius',
						__( 'Eckenradius', 'cf65-blocks' ),
						40
					) }
				</PanelBody>
			) }
		</>
	);
}
