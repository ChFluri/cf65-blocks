/**
 * Panels „Transformieren“ und „Bewegungseffekte“ (Tab „Erweitert“).
 */
import {
	Button,
	CheckboxControl,
	Notice,
	PanelBody,
	RangeControl,
	SelectControl,
} from '@wordpress/components';
import { useContext, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

import { LabelShown, ResetButton } from '../components/control-header';
import LengthControl from '../components/length-control';
import ResponsiveControl from '../components/responsive-control';
import ResponsiveLength from '../components/responsive-length';
import { PANELS } from '../extensions/panels/definitions';
import {
	ATTRIBUTE,
	DEFAULT_DURATION,
	DEFAULT_PRESET,
	DEVICES,
	sanitizeMotion,
} from './motion';
import { playPreview } from './preview';
import { TRANSFORM_ATTRIBUTES } from './transform';

const ANGLE = /^(-?(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+))deg$/;

/**
 * @param {unknown} value Winkel wie `15deg`.
 * @return {number|undefined} Grad.
 */
export function parseAngle( value ) {
	const match = typeof value === 'string' ? ANGLE.exec( value ) : null;
	return match ? Number( match[ 1 ] ) : undefined;
}

/**
 * @param {unknown} value Zahl als Text.
 * @return {number|undefined} Zahl.
 */
export function parseNumber( value ) {
	if ( typeof value !== 'string' || value === '' ) {
		return undefined;
	}
	const number = Number( value );
	return Number.isFinite( number ) ? number : undefined;
}

/**
 * Schieberegler, der einen Text-Wert (`15deg`, `1.1`) setzt.
 *
 * @param {Object}                           props
 * @param {string}                           props.label    Beschriftung.
 * @param {string|undefined}                 props.value    Wert.
 * @param {(next: string|undefined) => void} props.onChange Setter.
 * @param {'angle'|'number'}                 props.kind     Werttyp.
 * @param {number}                           props.min      Minimum.
 * @param {number}                           props.max      Maximum.
 * @param {number}                           props.step     Schritt.
 * @return {Element} Control.
 */
function ValueRange( { label, value, onChange, kind, min, max, step } ) {
	const parse = kind === 'angle' ? parseAngle : parseNumber;
	const labelShown = useContext( LabelShown );
	const number = parse( value );
	return (
		<div className="cf65-control">
			{ number !== undefined && (
				<div className="cf65-length__tools">
					<ResetButton onClick={ () => onChange( undefined ) } />
				</div>
			) }
			<RangeControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ label }
				hideLabelFromVision={ labelShown }
				value={ number }
				initialPosition={ kind === 'angle' ? 0 : 1 }
				min={ min }
				max={ max }
				step={ step }
				onChange={ ( next ) => {
					if ( next === undefined || next === null || next === '' ) {
						onChange( undefined );
						return;
					}
					onChange(
						kind === 'angle' ? `${ next }deg` : String( next )
					);
				} }
			/>
		</div>
	);
}

/**
 * Schieberegler pro Gerät.
 *
 * @param {Object}                  props
 * @param {string}                  props.label         Beschriftung.
 * @param {string}                  props.attribute     Attribut.
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Control.
 */
function ResponsiveRange( {
	label,
	attribute,
	attributes,
	setAttributes,
	...range
} ) {
	return (
		<ResponsiveControl
			label={ label }
			value={ attributes[ attribute ] }
			onChange={ ( next ) => setAttributes( { [ attribute ]: next } ) }
		>
			{ ( value, onChange ) => (
				<ValueRange
					{ ...range }
					label={ label }
					value={ value }
					onChange={ onChange }
				/>
			) }
		</ResponsiveControl>
	);
}

const ORIGIN_LABELS = {
	'center center': __( 'Mitte', 'cf65-blocks' ),
	'top left': __( 'Oben links', 'cf65-blocks' ),
	'top center': __( 'Oben Mitte', 'cf65-blocks' ),
	'top right': __( 'Oben rechts', 'cf65-blocks' ),
	'center left': __( 'Mitte links', 'cf65-blocks' ),
	'center right': __( 'Mitte rechts', 'cf65-blocks' ),
	'bottom left': __( 'Unten links', 'cf65-blocks' ),
	'bottom center': __( 'Unten Mitte', 'cf65-blocks' ),
	'bottom right': __( 'Unten rechts', 'cf65-blocks' ),
};

/**
 * Panel „Transformieren“: Verschieben, Drehen, Skalieren, Neigen,
 * Ursprung; Normal und Hover.
 *
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panel.
 */
export function TransformPanel( { attributes, setAttributes } ) {
	const [ state, setState ] = useState( 'normal' );
	const props = { attributes, setAttributes };
	const set = ( attr ) => ( next ) => setAttributes( { [ attr ]: next } );
	const origins = PANELS.transform.styles.find(
		( entry ) => entry.attr === 'styleTransformOrigin'
	).values;
	const hasValues = TRANSFORM_ATTRIBUTES.some(
		( attr ) => attributes[ attr ] !== undefined
	);

	return (
		<PanelBody
			title={ __( 'Transformieren', 'cf65-blocks' ) }
			initialOpen={ false }
		>
			<div
				role="group"
				className="cf65-segments cf65-transform-states"
				aria-label={ __( 'Zustand', 'cf65-blocks' ) }
			>
				{ [
					[ 'normal', __( 'Normal', 'cf65-blocks' ) ],
					[ 'hover', __( 'Hover', 'cf65-blocks' ) ],
				].map( ( [ key, label ] ) => (
					<Button
						key={ key }
						isPressed={ state === key }
						onClick={ () => setState( key ) }
					>
						{ label }
					</Button>
				) ) }
			</div>
			{ state === 'normal' ? (
				<>
					<ResponsiveLength
						{ ...props }
						attribute="styleTranslateX"
						negative
						label={ __( 'Verschieben waagrecht', 'cf65-blocks' ) }
					/>
					<ResponsiveLength
						{ ...props }
						attribute="styleTranslateY"
						negative
						label={ __( 'Verschieben senkrecht', 'cf65-blocks' ) }
					/>
					<ResponsiveRange
						{ ...props }
						attribute="styleRotate"
						label={ __( 'Drehen (Grad)', 'cf65-blocks' ) }
						kind="angle"
						min={ -180 }
						max={ 180 }
						step={ 1 }
					/>
					<ResponsiveRange
						{ ...props }
						attribute="styleScale"
						label={ __( 'Skalieren', 'cf65-blocks' ) }
						kind="number"
						min={ 0 }
						max={ 3 }
						step={ 0.05 }
					/>
					<ResponsiveRange
						{ ...props }
						attribute="styleSkewX"
						label={ __( 'Neigen waagrecht (Grad)', 'cf65-blocks' ) }
						kind="angle"
						min={ -60 }
						max={ 60 }
						step={ 1 }
					/>
					<ResponsiveRange
						{ ...props }
						attribute="styleSkewY"
						label={ __( 'Neigen senkrecht (Grad)', 'cf65-blocks' ) }
						kind="angle"
						min={ -60 }
						max={ 60 }
						step={ 1 }
					/>
					<SelectControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __( 'Ursprung', 'cf65-blocks' ) }
						value={ attributes.styleTransformOrigin ?? '' }
						options={ [
							{
								label: __( 'Standard (Mitte)', 'cf65-blocks' ),
								value: '',
							},
							...origins.map( ( value ) => ( {
								label: ORIGIN_LABELS[ value ] ?? value,
								value,
							} ) ),
						] }
						onChange={ ( next ) =>
							setAttributes( {
								styleTransformOrigin: next || undefined,
							} )
						}
					/>
				</>
			) : (
				<>
					<p className="components-base-control__help">
						{ __(
							'Werte beim Darüberfahren mit der Maus; der Übergang dauert 0,3 s.',
							'cf65-blocks'
						) }
					</p>
					<LengthControl
						negative
						label={ __( 'Verschieben waagrecht', 'cf65-blocks' ) }
						value={ attributes.styleTranslateXHover }
						onChange={ set( 'styleTranslateXHover' ) }
					/>
					<LengthControl
						negative
						label={ __( 'Verschieben senkrecht', 'cf65-blocks' ) }
						value={ attributes.styleTranslateYHover }
						onChange={ set( 'styleTranslateYHover' ) }
					/>
					<ValueRange
						label={ __( 'Drehen (Grad)', 'cf65-blocks' ) }
						value={ attributes.styleRotateHover }
						onChange={ set( 'styleRotateHover' ) }
						kind="angle"
						min={ -180 }
						max={ 180 }
						step={ 1 }
					/>
					<ValueRange
						label={ __( 'Skalieren', 'cf65-blocks' ) }
						value={ attributes.styleScaleHover }
						onChange={ set( 'styleScaleHover' ) }
						kind="number"
						min={ 0 }
						max={ 3 }
						step={ 0.05 }
					/>
				</>
			) }
			{ hasValues && (
				<Button
					variant="secondary"
					size="small"
					onClick={ () =>
						setAttributes(
							Object.fromEntries(
								TRANSFORM_ATTRIBUTES.map( ( attr ) => [
									attr,
									undefined,
								] )
							)
						)
					}
				>
					{ __( 'Transformieren zurücksetzen', 'cf65-blocks' ) }
				</Button>
			) }
		</PanelBody>
	);
}

const PRESET_OPTIONS = [
	{ value: 'fade', label: __( 'Einblenden', 'cf65-blocks' ) },
	{ value: 'from-bottom', label: __( 'Von unten', 'cf65-blocks' ) },
	{ value: 'from-top', label: __( 'Von oben', 'cf65-blocks' ) },
	{ value: 'from-left', label: __( 'Von links', 'cf65-blocks' ) },
	{ value: 'from-right', label: __( 'Von rechts', 'cf65-blocks' ) },
	{ value: 'zoom-in', label: __( 'Heranzoomen', 'cf65-blocks' ) },
	{ value: 'zoom-out', label: __( 'Herauszoomen', 'cf65-blocks' ) },
	{ value: 'rotate', label: __( 'Eindrehen', 'cf65-blocks' ) },
	{ value: 'custom', label: __( 'Eigene Werte', 'cf65-blocks' ) },
];

const EASING_OPTIONS = [
	{ value: 'ease-out', label: __( 'Abbremsen (Standard)', 'cf65-blocks' ) },
	{ value: 'ease', label: __( 'Weich', 'cf65-blocks' ) },
	{ value: 'ease-in', label: __( 'Beschleunigen', 'cf65-blocks' ) },
	{
		value: 'ease-in-out',
		label: __( 'Beschleunigen und abbremsen', 'cf65-blocks' ),
	},
	{ value: 'linear', label: __( 'Gleichmässig', 'cf65-blocks' ) },
	{ value: 'back', label: __( 'Mit Überschwingen', 'cf65-blocks' ) },
];

const MODE_OPTIONS = [
	{ value: '', label: __( 'Aus', 'cf65-blocks' ) },
	{ value: 'in', label: __( 'Beim Hereinkommen', 'cf65-blocks' ) },
	{ value: 'out', label: __( 'Beim Hinausgehen', 'cf65-blocks' ) },
	{ value: 'in-out', label: __( 'Beides', 'cf65-blocks' ) },
];

export const DEVICE_LABELS = {
	desktop: __( 'Desktop', 'cf65-blocks' ),
	tablet: __( 'Tablet', 'cf65-blocks' ),
	mobile: __( 'Mobil', 'cf65-blocks' ),
};

/** Dauer der Scroll-Vorschau in ms (wie im CSS). */
const SCROLL_PREVIEW = 2000;

/**
 * Panel „Bewegungseffekte“.
 *
 * @param {Object}                  props
 * @param {string}                  props.clientId      Block (für die Vorschau).
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panel.
 */
export function MotionPanel( { clientId, attributes, setAttributes } ) {
	const motion = sanitizeMotion( attributes[ ATTRIBUTE ] ) ?? {};
	const type = motion.type ?? '';

	/**
	 * @param {Object} patch Änderungen (undefined = entfernen).
	 */
	const update = ( patch ) => {
		const next = { ...motion, ...patch };
		for ( const key of Object.keys( next ) ) {
			if ( next[ key ] === undefined || next[ key ] === '' ) {
				delete next[ key ];
			}
		}
		setAttributes( { [ ATTRIBUTE ]: next.type ? next : undefined } );
	};
	const field = ( key ) => ( next ) => update( { [ key ]: next } );
	const off = motion.off ?? [];

	const preview = () =>
		playPreview(
			clientId,
			type === 'scroll'
				? SCROLL_PREVIEW + 100
				: ( motion.duration ?? DEFAULT_DURATION ) +
						( motion.delay ?? 0 ) +
						100
		);

	return (
		<PanelBody
			title={ __( 'Bewegungseffekte', 'cf65-blocks' ) }
			initialOpen={ false }
		>
			<SelectControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ __( 'Effekt', 'cf65-blocks' ) }
				value={ type }
				options={ [
					{ value: '', label: __( 'Keiner', 'cf65-blocks' ) },
					{
						value: 'entrance',
						label: __( 'Beim Einblenden', 'cf65-blocks' ),
					},
					{
						value: 'scroll',
						label: __( 'Beim Scrollen', 'cf65-blocks' ),
					},
				] }
				onChange={ ( next ) =>
					setAttributes( {
						[ ATTRIBUTE ]: next
							? { type: next, ...( off.length ? { off } : {} ) }
							: undefined,
					} )
				}
				help={
					{
						entrance: __(
							'Einmal, sobald der Block ins Bild kommt.',
							'cf65-blocks'
						),
						scroll: __(
							'Abhängig vom Weg des Blocks durch das Fenster.',
							'cf65-blocks'
						),
					}[ type ]
				}
			/>
			{ type === 'entrance' && (
				<>
					<SelectControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __( 'Art', 'cf65-blocks' ) }
						value={ motion.preset ?? DEFAULT_PRESET }
						options={ PRESET_OPTIONS }
						onChange={ field( 'preset' ) }
					/>
					{ motion.preset === 'custom' && (
						<>
							<LengthControl
								label={ __( 'Start waagrecht', 'cf65-blocks' ) }
								value={ motion.x }
								onChange={ field( 'x' ) }
							/>
							<LengthControl
								label={ __( 'Start senkrecht', 'cf65-blocks' ) }
								value={ motion.y }
								onChange={ field( 'y' ) }
							/>
							<RangeControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __(
									'Start Skalierung',
									'cf65-blocks'
								) }
								value={ motion.scale }
								min={ 0 }
								max={ 3 }
								step={ 0.05 }
								allowReset
								onChange={ field( 'scale' ) }
							/>
							<RangeControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __(
									'Start Drehung (Grad)',
									'cf65-blocks'
								) }
								value={ motion.rotate }
								min={ -180 }
								max={ 180 }
								step={ 1 }
								allowReset
								onChange={ field( 'rotate' ) }
							/>
							<RangeControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __( 'Start Deckkraft', 'cf65-blocks' ) }
								value={ motion.opacity ?? 0 }
								min={ 0 }
								max={ 1 }
								step={ 0.05 }
								onChange={ field( 'opacity' ) }
							/>
						</>
					) }
					<RangeControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __( 'Dauer (ms)', 'cf65-blocks' ) }
						value={ motion.duration ?? DEFAULT_DURATION }
						min={ 100 }
						max={ 3000 }
						step={ 50 }
						onChange={ field( 'duration' ) }
					/>
					<RangeControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __( 'Verzögerung (ms)', 'cf65-blocks' ) }
						value={ motion.delay ?? 0 }
						min={ 0 }
						max={ 3000 }
						step={ 50 }
						onChange={ field( 'delay' ) }
					/>
					<SelectControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __( 'Verlauf', 'cf65-blocks' ) }
						value={ motion.easing ?? 'ease-out' }
						options={ EASING_OPTIONS }
						onChange={ field( 'easing' ) }
					/>
				</>
			) }
			{ type === 'scroll' && (
				<>
					<RangeControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __(
							'Senkrecht verschieben (px)',
							'cf65-blocks'
						) }
						help={ __(
							'Positiv: Der Block kommt von weiter unten und läuft schneller als die Seite.',
							'cf65-blocks'
						) }
						value={ motion.scrollY ?? 0 }
						min={ -300 }
						max={ 300 }
						step={ 10 }
						onChange={ field( 'scrollY' ) }
					/>
					<RangeControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __(
							'Waagrecht verschieben (px)',
							'cf65-blocks'
						) }
						value={ motion.scrollX ?? 0 }
						min={ -300 }
						max={ 300 }
						step={ 10 }
						onChange={ field( 'scrollX' ) }
					/>
					<RangeControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __( 'Drehen (Grad)', 'cf65-blocks' ) }
						value={ motion.scrollRotate ?? 0 }
						min={ -180 }
						max={ 180 }
						step={ 5 }
						onChange={ field( 'scrollRotate' ) }
					/>
					<SelectControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __( 'Deckkraft', 'cf65-blocks' ) }
						value={ motion.scrollOpacity ?? '' }
						options={ MODE_OPTIONS }
						onChange={ field( 'scrollOpacity' ) }
					/>
					<SelectControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __( 'Skalieren', 'cf65-blocks' ) }
						value={ motion.scrollScale ?? '' }
						options={ MODE_OPTIONS }
						onChange={ field( 'scrollScale' ) }
					/>
					{ motion.scrollScale && (
						<RangeControl
							__nextHasNoMarginBottom
							__next40pxDefaultSize
							label={ __( 'Skalierung am Rand', 'cf65-blocks' ) }
							value={ motion.scrollScaleValue ?? 0.8 }
							min={ 0.1 }
							max={ 2 }
							step={ 0.05 }
							onChange={ field( 'scrollScaleValue' ) }
						/>
					) }
					<SelectControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __( 'Unschärfe', 'cf65-blocks' ) }
						value={ motion.scrollBlur ?? '' }
						options={ MODE_OPTIONS }
						onChange={ field( 'scrollBlur' ) }
					/>
					{ motion.scrollBlur && (
						<RangeControl
							__nextHasNoMarginBottom
							__next40pxDefaultSize
							label={ __(
								'Unschärfe am Rand (px)',
								'cf65-blocks'
							) }
							value={ motion.scrollBlurValue ?? 8 }
							min={ 1 }
							max={ 30 }
							step={ 1 }
							onChange={ field( 'scrollBlurValue' ) }
						/>
					) }
				</>
			) }
			{ type && (
				<>
					<fieldset className="cf65-motion-devices">
						<legend className="components-base-control__label">
							{ __( 'Ausschalten auf', 'cf65-blocks' ) }
						</legend>
						{ DEVICES.map( ( device ) => (
							<CheckboxControl
								__nextHasNoMarginBottom
								key={ device }
								label={ DEVICE_LABELS[ device ] }
								checked={ off.includes( device ) }
								disabled={
									! off.includes( device ) &&
									off.length === DEVICES.length - 1
								}
								onChange={ ( checked ) => {
									const next = DEVICES.filter( ( item ) =>
										item === device
											? checked
											: off.includes( item )
									);
									update( {
										off: next.length ? next : undefined,
									} );
								} }
							/>
						) ) }
					</fieldset>
					<Button variant="secondary" onClick={ preview }>
						{ __( 'Vorschau abspielen', 'cf65-blocks' ) }
					</Button>
					<Notice status="info" isDismissible={ false }>
						{ __(
							'Im Editor nur über die Vorschau sichtbar. Wer im System „Bewegung reduzieren“ eingestellt hat, sieht keine Bewegung.',
							'cf65-blocks'
						) }
					</Notice>
				</>
			) }
		</PanelBody>
	);
}
