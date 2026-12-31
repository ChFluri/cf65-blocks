/**
 * Schatten und Filter: Voreinstellung wählen oder frei einstellen.
 */
import { ToggleControl } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

import ChoiceControl from './choice-control';
import { ColorField } from './color-panel';
import {
	CUSTOM_SHADOW,
	FILTER_PRESETS,
	FILTERS,
	formatFilter,
	formatShadow,
	formatTextShadow,
	parseFilter,
	parseShadow,
	SHADOW_PRESETS,
} from './effect-values';
import HoverField from './hover-field';
import LengthControl from './length-control';
import NumberSlider from './number-slider';

const SHADOW_LABELS = [
	__( 'Keiner', 'cf65-blocks' ),
	__( 'Klein', 'cf65-blocks' ),
	__( 'Mittel', 'cf65-blocks' ),
	__( 'Gross', 'cf65-blocks' ),
];

const FILTER_LABELS = [
	__( 'Keiner', 'cf65-blocks' ),
	__( 'Schwarzweiss', 'cf65-blocks' ),
	__( 'Sepia', 'cf65-blocks' ),
	__( 'Heller', 'cf65-blocks' ),
	__( 'Dunkler', 'cf65-blocks' ),
	__( 'Mehr Kontrast', 'cf65-blocks' ),
	__( 'Kräftige Farben', 'cf65-blocks' ),
	__( 'Blasse Farben', 'cf65-blocks' ),
	__( 'Unscharf', 'cf65-blocks' ),
];

const SLIDER_LABELS = {
	brightness: __( 'Helligkeit', 'cf65-blocks' ),
	contrast: __( 'Kontrast', 'cf65-blocks' ),
	saturate: __( 'Sättigung', 'cf65-blocks' ),
	grayscale: __( 'Graustufen', 'cf65-blocks' ),
	sepia: __( 'Sepia', 'cf65-blocks' ),
	'hue-rotate': __( 'Farbton (Grad)', 'cf65-blocks' ),
	blur: __( 'Unschärfe (px)', 'cf65-blocks' ),
};

const CUSTOM = 'custom';

/**
 * Auswahl mit „Eigener Wert“; die Regler dazu zeigt `children`.
 *
 * @param {Object}                                                       props
 * @param {string}                                                       props.label         Beschriftung.
 * @param {string}                                                       props.attribute     Attribut (bei Hover mit Endung `Hover`).
 * @param {Object}                                                       props.attributes    Attribute.
 * @param {(attrs: Object) => void}                                      props.setAttributes Setter.
 * @param {string[]}                                                     props.presets       Voreinstellungen.
 * @param {string[]}                                                     props.labels        Beschriftungen dazu.
 * @param {(value: string|undefined) => string}                          props.start         Eigener Wert, mit dem man beginnt.
 * @param {(value: string, onChange: (next: string) => void) => Element} props.children      Regler.
 * @return {Element} Bedienelement.
 */
function PresetOrCustom( {
	label,
	attribute,
	attributes,
	setAttributes,
	presets,
	labels,
	start,
	children,
} ) {
	// Attribut, für das „Eigener Wert“ gewählt ist. Nötig, weil ein Regler
	// zufällig genau eine Voreinstellung treffen kann.
	const [ custom, setCustom ] = useState();
	return (
		<HoverField
			attribute={ attribute }
			attributes={ attributes }
			setAttributes={ setAttributes }
		>
			{ ( { name, value, onChange, inherited, tools } ) => {
				const isCustom =
					!! value &&
					( custom === name || ! presets.includes( value ) );
				return (
					<>
						<ChoiceControl
							label={ label }
							value={ isCustom ? CUSTOM : value }
							options={ [
								{
									label: __( 'Standard', 'cf65-blocks' ),
									value: '',
								},
								...presets.map( ( preset, i ) => ( {
									label: labels[ i ],
									value: preset,
								} ) ),
								{
									label: __( 'Eigener Wert', 'cf65-blocks' ),
									value: CUSTOM,
								},
							] }
							onChange={ ( next ) => {
								setCustom( next === CUSTOM ? name : undefined );
								onChange(
									next === CUSTOM
										? start( value ?? inherited )
										: next
								);
							} }
							tools={ tools }
						/>
						{ isCustom && (
							<div
								role="group"
								aria-label={ label }
								className="cf65-effect"
							>
								{ children( value, ( next ) => {
									setCustom( name );
									onChange( next );
								} ) }
							</div>
						) }
					</>
				);
			} }
		</HoverField>
	);
}

/**
 * @param {Object}                  props
 * @param {string}                  props.label         Beschriftung.
 * @param {string}                  props.attribute     Attribut.
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @param {boolean}                 [props.text]        Textschatten: ohne Ausdehnung und „nach innen“.
 * @return {Element} Schatten, normal und bei Hover.
 */
export function ShadowControl( { text = false, ...props } ) {
	const format = text ? formatTextShadow : formatShadow;
	return (
		<PresetOrCustom
			{ ...props }
			presets={ SHADOW_PRESETS }
			labels={ SHADOW_LABELS }
			start={ ( value ) =>
				format( parseShadow( value ) ?? CUSTOM_SHADOW )
			}
		>
			{ ( value, onChange ) => {
				const parts = parseShadow( value );
				if ( ! parts ) {
					return (
						<p className="components-base-control__help">
							{ __(
								'Dieser Schatten hat mehrere Lagen (z. B. aus Stackable) und bleibt so. Für die Regler zuerst eine Voreinstellung wählen.',
								'cf65-blocks'
							) }
						</p>
					);
				}
				const set = ( key ) => ( next ) =>
					onChange(
						format( {
							...parts,
							[ key ]: next ?? CUSTOM_SHADOW[ key ],
						} )
					);
				const length = ( key, label, maxPx, negative ) => (
					<LengthControl
						label={ label }
						value={ parts[ key ] }
						onChange={ set( key ) }
						maxPx={ maxPx }
						negative={ negative }
						units={ [ 'px', 'em', 'rem' ] }
					/>
				);
				return (
					<>
						<ColorField
							label={ __( 'Schattenfarbe', 'cf65-blocks' ) }
							value={ parts.color }
							onChange={ set( 'color' ) }
						/>
						{ length(
							'x',
							__( 'Versatz waagrecht', 'cf65-blocks' ),
							50,
							true
						) }
						{ length(
							'y',
							__( 'Versatz senkrecht', 'cf65-blocks' ),
							50,
							true
						) }
						{ length(
							'blur',
							__( 'Weichheit', 'cf65-blocks' ),
							100
						) }
						{ ! text && (
							<>
								{ length(
									'spread',
									__( 'Ausdehnung', 'cf65-blocks' ),
									50,
									true
								) }
								<ToggleControl
									__nextHasNoMarginBottom
									label={ __(
										'Schatten nach innen',
										'cf65-blocks'
									) }
									checked={ parts.inset }
									onChange={ set( 'inset' ) }
								/>
							</>
						) }
					</>
				);
			} }
		</PresetOrCustom>
	);
}

/**
 * @param {Object}                  props
 * @param {string}                  props.label         Beschriftung.
 * @param {string}                  props.attribute     Attribut.
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Filter, normal und bei Hover.
 */
export function FilterControl( props ) {
	return (
		<PresetOrCustom
			{ ...props }
			presets={ FILTER_PRESETS }
			labels={ FILTER_LABELS }
			start={ ( value ) => formatFilter( parseFilter( value ) ) }
		>
			{ ( value, onChange ) => {
				const values = parseFilter( value );
				return FILTERS.map( ( { name, neutral, max, step } ) => (
					<NumberSlider
						key={ name }
						label={ SLIDER_LABELS[ name ] }
						value={ values[ name ] }
						fallback={ neutral }
						min={ 0 }
						max={ max }
						step={ step }
						onChange={ ( next ) =>
							onChange(
								formatFilter( {
									...values,
									[ name ]:
										next === undefined
											? undefined
											: Number( next ),
								} )
							)
						}
					/>
				) );
			} }
		</PresetOrCustom>
	);
}
