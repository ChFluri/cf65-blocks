/**
 * Gemeinsame Bedienelemente für Bilder (Bild, Video Popup): Seitenverhältnis,
 * Ausschnitt, Zoom und Farbschicht.
 */
import { FocalPointPicker, PanelBody } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import imageMetadata from '../blocks/image/block.json';
import { LARGER, withDeviceValue } from './cascade';
import ChoiceControl from './choice-control';
import ColorPanel, { ColorField } from './color-panel';
import { ControlHeader, ResetButton } from './control-header';
import DeviceSwitch, { useDevice } from './device-switch';
import HoverField from './hover-field';
import NumberSlider from './number-slider';

/**
 * Optionen in der Reihenfolge der erlaubten Werte aus der block.json des Bildes.
 *
 * @param {string}   attr   Attribut.
 * @param {string[]} labels Beschriftungen; fehlende zeigen den Wert.
 * @return {Array<{label: string, value: string}>} Optionen ('' = Standard).
 */
const enumOptions = ( attr, labels ) => [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	...imageMetadata.supports.cf65.styles
		.find( ( entry ) => entry.attr === attr )
		.values.map( ( value, i ) => ( {
			label: labels[ i ] ?? value,
			value,
		} ) ),
];

export const RATIOS = enumOptions( 'aspectRatio', [
	__( 'Original', 'cf65-blocks' ),
] ).map( ( option ) => ( {
	...option,
	label: option.label.replace( '/', ':' ),
} ) );

const FITS = enumOptions( 'objectFit', [
	__( 'Füllen (zuschneiden)', 'cf65-blocks' ),
	__( 'Einpassen (ganz sichtbar)', 'cf65-blocks' ),
	__( 'Strecken', 'cf65-blocks' ),
	__( 'Originalgrösse', 'cf65-blocks' ),
] );

export const BLENDS = enumOptions( 'overlayBlend', [
	__( 'Multiplizieren', 'cf65-blocks' ),
	__( 'Negativ multiplizieren', 'cf65-blocks' ),
	__( 'Ineinanderkopieren', 'cf65-blocks' ),
	__( 'Abdunkeln', 'cf65-blocks' ),
	__( 'Aufhellen', 'cf65-blocks' ),
	__( 'Farbig abwedeln', 'cf65-blocks' ),
	__( 'Farbig nachbelichten', 'cf65-blocks' ),
	__( 'Hartes Licht', 'cf65-blocks' ),
	__( 'Weiches Licht', 'cf65-blocks' ),
	__( 'Differenz', 'cf65-blocks' ),
	__( 'Ausschluss', 'cf65-blocks' ),
	__( 'Farbton', 'cf65-blocks' ),
	__( 'Sättigung', 'cf65-blocks' ),
	__( 'Farbe', 'cf65-blocks' ),
	__( 'Luminanz', 'cf65-blocks' ),
] );

/**
 * Fokuspunkt pro Gerät in Prozent.
 *
 * @param {Object}                  props
 * @param {string}                  props.src           Bild.
 * @param {string}                  [props.x]           Attribut der waagrechten Lage.
 * @param {string}                  [props.y]           Attribut der senkrechten Lage.
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Control.
 */
export function FocalPoint( {
	src,
	x = 'focalX',
	y = 'focalY',
	attributes,
	setAttributes,
} ) {
	const device = useDevice();
	const focalX = attributes[ x ];
	const focalY = attributes[ y ];
	const label = __( 'Fokuspunkt', 'cf65-blocks' );
	const read = ( values ) => {
		const key = [ device, ...LARGER[ device ] ].find(
			( name ) => values?.[ name ]
		);
		return parseFloat( values?.[ key ] ?? '50' ) / 100;
	};
	const percent = ( value ) => `${ Math.round( value * 100 ) }%`;
	const set = ( point ) =>
		setAttributes( {
			[ x ]: withDeviceValue(
				focalX,
				device,
				point && percent( point.x )
			),
			[ y ]: withDeviceValue(
				focalY,
				device,
				point && percent( point.y )
			),
		} );
	const has = ( key ) => !! ( focalX?.[ key ] || focalY?.[ key ] );
	return (
		<div role="group" aria-label={ label } className="cf65-control">
			<ControlHeader label={ label }>
				<DeviceSwitch device={ device } has={ has } />
				{ has( device ) && (
					<span className="cf65-control__end">
						<ResetButton onClick={ () => set( undefined ) } />
					</span>
				) }
			</ControlHeader>
			<FocalPointPicker
				__nextHasNoMarginBottom
				url={ src }
				value={ { x: read( focalX ), y: read( focalY ) } }
				onChange={ set }
			/>
		</div>
	);
}

/**
 * @param {Object}                  props
 * @param {string|null}             props.src           Angezeigtes Bild.
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panel „Bildausschnitt & Zoom“.
 */
export function CropPanel( { src, attributes, setAttributes } ) {
	const props = { attributes, setAttributes };
	return (
		<PanelBody
			title={ __( 'Bildausschnitt & Zoom', 'cf65-blocks' ) }
			initialOpen={ false }
		>
			<ChoiceControl
				label={ __( 'Einpassung', 'cf65-blocks' ) }
				value={ attributes.objectFit }
				options={ FITS }
				onChange={ ( next ) => setAttributes( { objectFit: next } ) }
			/>
			{ src && <FocalPoint { ...props } src={ src } /> }
			<HoverField { ...props } attribute="zoom">
				{ ( { inherited, ...field } ) => (
					<NumberSlider
						{ ...field }
						label={ __( 'Zoom', 'cf65-blocks' ) }
						fallback={ Number( inherited ?? 1 ) }
						min={ 1 }
						max={ 3 }
						step={ 0.05 }
					/>
				) }
			</HoverField>
		</PanelBody>
	);
}

/**
 * @param {Object}                  props
 * @param {string}                  [props.prefix]      Anfang der Attributnamen.
 * @param {number}                  [props.opacity]     Deckkraft ohne Angabe.
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panel „Farbschicht über dem Bild“.
 */
export function OverlayPanel( {
	prefix = 'overlay',
	opacity = 0.5,
	attributes,
	setAttributes,
} ) {
	const props = { attributes, setAttributes };
	const set = ( name ) => ( next ) =>
		setAttributes( { [ prefix + name ]: next } );
	const get = ( name ) => attributes[ prefix + name ];
	return (
		<ColorPanel
			title={ __( 'Farbschicht über dem Bild', 'cf65-blocks' ) }
			initialOpen={ false }
			colorSettings={ [
				{
					label: __( 'Farbschicht', 'cf65-blocks' ),
					value: get( 'Color' ),
					onChange: set( 'Color' ),
					hover: {
						value: get( 'ColorHover' ),
						onChange: set( 'ColorHover' ),
					},
				},
			] }
		>
			<ColorField
				label={ __( 'Zweite Farbe (Verlauf)', 'cf65-blocks' ) }
				value={ get( 'Color2' ) }
				onChange={ set( 'Color2' ) }
			/>
			{ get( 'Color2' ) && (
				<NumberSlider
					label={ __( 'Winkel (Grad)', 'cf65-blocks' ) }
					value={ get( 'Angle' )?.replace( 'deg', '' ) }
					onChange={ ( next ) =>
						set( 'Angle' )( next && `${ next }deg` )
					}
					fallback={ 180 }
					min={ 0 }
					max={ 360 }
					step={ 15 }
				/>
			) }
			<HoverField { ...props } attribute={ `${ prefix }Opacity` }>
				{ ( { inherited, ...field } ) => (
					<NumberSlider
						{ ...field }
						label={ __(
							'Deckkraft der Farbschicht',
							'cf65-blocks'
						) }
						fallback={ Number( inherited ?? opacity ) }
						min={ 0 }
						max={ 1 }
						step={ 0.05 }
					/>
				) }
			</HoverField>
			<ChoiceControl
				label={ __( 'Mischmodus', 'cf65-blocks' ) }
				value={ get( 'Blend' ) }
				options={ BLENDS }
				onChange={ set( 'Blend' ) }
			/>
		</ColorPanel>
	);
}
