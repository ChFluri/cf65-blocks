/**
 * Tab „Style“ des Bildes.
 */
import { FocalPointPicker, PanelBody } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import { LARGER, withDeviceValue } from '../../components/cascade';
import ChoiceControl from '../../components/choice-control';
import ColorPanel, { ColorField } from '../../components/color-panel';
import { ControlHeader, ResetButton } from '../../components/control-header';
import { sideIcons } from '../../components/control-icons';
import DeviceSwitch, { useDevice } from '../../components/device-switch';
import HoverField from '../../components/hover-field';
import NumberSlider from '../../components/number-slider';
import ResponsiveLength from '../../components/responsive-length';
import ResponsiveSelect from '../../components/responsive-select';
import SidesControl from '../../components/sides-control';
import metadata from './block.json';

/**
 * Optionen in der Reihenfolge der erlaubten Werte aus block.json.
 *
 * @param {string}   attr   Attribut.
 * @param {string[]} labels Beschriftungen; fehlende zeigen den Wert.
 * @return {Array<{label: string, value: string}>} Optionen ('' = Standard).
 */
const enumOptions = ( attr, labels ) => [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	...metadata.supports.cf65.styles
		.find( ( entry ) => entry.attr === attr )
		.values.map( ( value, i ) => ( {
			label: labels[ i ] ?? value,
			value,
		} ) ),
];

const RATIOS = enumOptions( 'aspectRatio', [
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

const SHADOWS = enumOptions( 'imageShadow', [
	__( 'Keiner', 'cf65-blocks' ),
	__( 'Klein', 'cf65-blocks' ),
	__( 'Mittel', 'cf65-blocks' ),
	__( 'Gross', 'cf65-blocks' ),
] );

const FILTERS = enumOptions( 'imageFilter', [
	__( 'Keiner', 'cf65-blocks' ),
	__( 'Schwarzweiss', 'cf65-blocks' ),
	__( 'Sepia', 'cf65-blocks' ),
	__( 'Heller', 'cf65-blocks' ),
	__( 'Dunkler', 'cf65-blocks' ),
	__( 'Mehr Kontrast', 'cf65-blocks' ),
	__( 'Kräftige Farben', 'cf65-blocks' ),
	__( 'Blasse Farben', 'cf65-blocks' ),
	__( 'Unscharf', 'cf65-blocks' ),
] );

const BLENDS = enumOptions( 'overlayBlend', [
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

const CORNERS = [
	[ 'TopLeft', __( 'oben links', 'cf65-blocks' ), sideIcons.topLeft ],
	[ 'TopRight', __( 'oben rechts', 'cf65-blocks' ), sideIcons.topRight ],
	[
		'BottomRight',
		__( 'unten rechts', 'cf65-blocks' ),
		sideIcons.bottomRight,
	],
	[ 'BottomLeft', __( 'unten links', 'cf65-blocks' ), sideIcons.bottomLeft ],
].map( ( [ name, label, icon ] ) => ( {
	attribute: `borderRadius${ name }`,
	label,
	icon,
	shared: 'borderRadius',
} ) );

/**
 * Fokuspunkt pro Gerät (Attribute `focalX` und `focalY`, Prozent).
 *
 * @param {Object}                  props
 * @param {string}                  props.src           Bild.
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Control.
 */
function FocalPoint( { src, attributes, setAttributes } ) {
	const device = useDevice();
	const { focalX, focalY } = attributes;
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
			focalX: withDeviceValue(
				focalX,
				device,
				point && percent( point.x )
			),
			focalY: withDeviceValue(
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
 * @return {Element} Panels.
 */
export default function StylePanels( { src, attributes, setAttributes } ) {
	const props = { attributes, setAttributes };
	const set = ( attribute ) => ( next ) =>
		setAttributes( { [ attribute ]: next } );

	return (
		<>
			<PanelBody title={ __( 'Grösse & Form', 'cf65-blocks' ) }>
				<ResponsiveLength
					{ ...props }
					attribute="imageWidth"
					label={ __( 'Breite', 'cf65-blocks' ) }
				/>
				<ResponsiveLength
					{ ...props }
					attribute="imageHeight"
					label={ __( 'Höhe', 'cf65-blocks' ) }
				/>
				<ResponsiveSelect
					{ ...props }
					attribute="aspectRatio"
					label={ __( 'Seitenverhältnis', 'cf65-blocks' ) }
					options={ RATIOS }
				/>
				<SidesControl
					{ ...props }
					label={ __( 'Eckenradius', 'cf65-blocks' ) }
					shared={ [ { attribute: 'borderRadius' } ] }
					sides={ CORNERS }
					responsive={ false }
					corners
				/>
			</PanelBody>
			<PanelBody
				title={ __( 'Bildausschnitt & Zoom', 'cf65-blocks' ) }
				initialOpen={ false }
			>
				<ChoiceControl
					label={ __( 'Einpassung', 'cf65-blocks' ) }
					value={ attributes.objectFit }
					options={ FITS }
					onChange={ set( 'objectFit' ) }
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
			<PanelBody
				title={ __( 'Bildschatten & Filter', 'cf65-blocks' ) }
				initialOpen={ false }
			>
				<HoverField { ...props } attribute="imageShadow">
					{ ( { value, onChange, tools } ) => (
						<ChoiceControl
							label={ __( 'Bildschatten', 'cf65-blocks' ) }
							value={ value }
							options={ SHADOWS }
							onChange={ onChange }
							tools={ tools }
						/>
					) }
				</HoverField>
				<HoverField { ...props } attribute="imageFilter">
					{ ( { value, onChange, tools } ) => (
						<ChoiceControl
							label={ __( 'Filter', 'cf65-blocks' ) }
							value={ value }
							options={ FILTERS }
							onChange={ onChange }
							tools={ tools }
						/>
					) }
				</HoverField>
			</PanelBody>
			<ColorPanel
				title={ __( 'Farbschicht über dem Bild', 'cf65-blocks' ) }
				initialOpen={ false }
				colorSettings={ [
					{
						label: __( 'Farbschicht', 'cf65-blocks' ),
						value: attributes.overlayColor,
						onChange: set( 'overlayColor' ),
						hover: {
							value: attributes.overlayColorHover,
							onChange: set( 'overlayColorHover' ),
						},
					},
				] }
			>
				<ColorField
					label={ __( 'Zweite Farbe (Verlauf)', 'cf65-blocks' ) }
					value={ attributes.overlayColor2 }
					onChange={ set( 'overlayColor2' ) }
				/>
				{ attributes.overlayColor2 && (
					<NumberSlider
						label={ __( 'Winkel (Grad)', 'cf65-blocks' ) }
						value={ attributes.overlayAngle?.replace( 'deg', '' ) }
						onChange={ ( next ) =>
							setAttributes( {
								overlayAngle: next && `${ next }deg`,
							} )
						}
						fallback={ 180 }
						min={ 0 }
						max={ 360 }
						step={ 15 }
					/>
				) }
				<HoverField { ...props } attribute="overlayOpacity">
					{ ( { inherited, ...field } ) => (
						<NumberSlider
							{ ...field }
							label={ __(
								'Deckkraft der Farbschicht',
								'cf65-blocks'
							) }
							fallback={ Number( inherited ?? 0.5 ) }
							min={ 0 }
							max={ 1 }
							step={ 0.05 }
						/>
					) }
				</HoverField>
				<ChoiceControl
					label={ __( 'Mischmodus', 'cf65-blocks' ) }
					value={ attributes.overlayBlend }
					options={ BLENDS }
					onChange={ set( 'overlayBlend' ) }
				/>
			</ColorPanel>
			<ColorPanel
				title={ __( 'Farben', 'cf65-blocks' ) }
				initialOpen={ false }
				colorSettings={ [
					{
						label: __( 'Bildunterschrift', 'cf65-blocks' ),
						value: attributes.captionColor,
						onChange: set( 'captionColor' ),
					},
				] }
			/>
		</>
	);
}
