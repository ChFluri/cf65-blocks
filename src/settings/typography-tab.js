/**
 * Tab „Typografie“: Schriftstile der cf65-Blöcke.
 */
import {
	BaseControl,
	ColorPalette,
	PanelBody,
	SelectControl,
	TextControl,
} from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';

import LengthControl from '../components/length-control';
import { COLOR_VARIABLE } from './colors';

const ELEMENTS = [
	...[ 1, 2, 3, 4, 5, 6 ].map( ( level ) => [
		`h${ level }`,
		sprintf(
			/* translators: %d: heading level */
			__( 'Überschrift %d', 'cf65-blocks' ),
			level
		),
	] ),
	[ 'subtitle', __( 'Untertitel', 'cf65-blocks' ) ],
	[ 'text', __( 'Text', 'cf65-blocks' ) ],
	[ 'button', __( 'Button', 'cf65-blocks' ) ],
];

const DEFAULT_OPTION = { value: '', label: __( 'Standard', 'cf65-blocks' ) };

const DEVICES = [
	[ 'desktop', __( 'Schriftgrösse Desktop', 'cf65-blocks' ) ],
	[ 'tablet', __( 'Schriftgrösse Tablet', 'cf65-blocks' ) ],
	[ 'mobile', __( 'Schriftgrösse Mobil', 'cf65-blocks' ) ],
];

const WEIGHTS = [
	DEFAULT_OPTION,
	...[ 100, 200, 300, 400, 500, 600, 700, 800, 900 ].map( ( weight ) => ( {
		value: String( weight ),
		label: String( weight ),
	} ) ),
];

const TRANSFORMS = [
	DEFAULT_OPTION,
	{ value: 'none', label: __( 'Keine', 'cf65-blocks' ) },
	{ value: 'uppercase', label: __( 'GROSSBUCHSTABEN', 'cf65-blocks' ) },
	{ value: 'lowercase', label: __( 'kleinbuchstaben', 'cf65-blocks' ) },
	{ value: 'capitalize', label: __( 'Wortanfänge Gross', 'cf65-blocks' ) },
];

const FIELD = { __nextHasNoMarginBottom: true, __next40pxDefaultSize: true };

/**
 * @param {Object|undefined}        object Objekt.
 * @param {string}                  key    Schlüssel.
 * @param {string|Object|undefined} value  Wert; leer entfernt den Schlüssel.
 * @return {Object} Kopie.
 */
function withValue( object, key, value ) {
	const next = { ...object, [ key ]: value };
	if (
		value === undefined ||
		value === '' ||
		( typeof value === 'object' && ! Object.keys( value ).length )
	) {
		delete next[ key ];
	}
	return next;
}

/**
 * @param {Object}                                                props
 * @param {string}                                                props.element Element.
 * @param {string}                                                props.title   Titel.
 * @param {Object}                                                props.values  Werte.
 * @param {Array}                                                 props.fonts   Schriften.
 * @param {Array}                                                 props.palette Farben.
 * @param {(key: string, value: string|Object|undefined) => void} props.set     Setter.
 * @return {Element} Bereich.
 */
function ElementPanel( { element, title, values, fonts, palette, set } ) {
	const changed = Object.keys( values ).length > 0;
	return (
		<PanelBody
			title={ changed ? `${ title } •` : title }
			initialOpen={ false }
		>
			<div className="cf65-settings__grid">
				<SelectControl
					{ ...FIELD }
					label={ __( 'Schriftart', 'cf65-blocks' ) }
					value={ values.fontFamily ?? '' }
					options={ [ DEFAULT_OPTION, ...fonts ] }
					onChange={ ( next ) => set( 'fontFamily', next ) }
				/>
				<SelectControl
					{ ...FIELD }
					label={ __( 'Schriftstärke', 'cf65-blocks' ) }
					value={ values.fontWeight ?? '' }
					options={ WEIGHTS }
					onChange={ ( next ) => set( 'fontWeight', next ) }
				/>
				<SelectControl
					{ ...FIELD }
					label={ __( 'Schreibweise', 'cf65-blocks' ) }
					value={ values.textTransform ?? '' }
					options={ TRANSFORMS }
					onChange={ ( next ) => set( 'textTransform', next ) }
				/>
				{ DEVICES.map( ( [ device, label ] ) => (
					<LengthControl
						slider={ false }
						key={ device }
						label={ label }
						value={ values.fontSize?.[ device ] }
						onChange={ ( next ) =>
							set(
								'fontSize',
								withValue( values.fontSize, device, next )
							)
						}
					/>
				) ) }
				<TextControl
					{ ...FIELD }
					label={ __( 'Zeilenhöhe', 'cf65-blocks' ) }
					type="number"
					min="0"
					step="0.05"
					value={ values.lineHeight ?? '' }
					onChange={ ( next ) => set( 'lineHeight', next ) }
				/>
				<LengthControl
					slider={ false }
					label={ __( 'Zeichenabstand', 'cf65-blocks' ) }
					value={ values.letterSpacing }
					onChange={ ( next ) => set( 'letterSpacing', next ) }
				/>
			</div>
			<BaseControl
				__nextHasNoMarginBottom
				id={ `cf65-color-${ element }` }
				label={ __( 'Farbe', 'cf65-blocks' ) }
			>
				<ColorPalette
					aria-label={ __( 'Farbe', 'cf65-blocks' ) }
					colors={ palette }
					value={ values.color }
					onChange={ ( next ) => set( 'color', next ) }
				/>
			</BaseControl>
		</PanelBody>
	);
}

/**
 * @param {Object}                 props
 * @param {Object}                 props.typography Werte nach Element.
 * @param {Array}                  props.colors     Globale Farben.
 * @param {Array}                  props.fonts      Wählbare Schriften.
 * @param {(next: Object) => void} props.onChange   Setter.
 * @return {Element} Tab.
 */
export default function TypographyTab( {
	typography,
	colors,
	fonts,
	onChange,
} ) {
	const palette = colors.map( ( { name, slug } ) => ( {
		name,
		color: `var(${ COLOR_VARIABLE }${ slug })`,
	} ) );
	// Palette mit den noch ungespeicherten Werten zeigen.
	const variables = Object.fromEntries(
		colors.map( ( { slug, color } ) => [ COLOR_VARIABLE + slug, color ] )
	);

	return (
		<div style={ variables }>
			<p>
				{ __(
					'Gilt für die Blöcke Überschrift, Untertitel, Text und Button von cf65. Einstellungen am einzelnen Block haben Vorrang. Weitere Schriften lassen sich in der WordPress-Schriftbibliothek installieren.',
					'cf65-blocks'
				) }
			</p>
			{ ELEMENTS.map( ( [ element, title ] ) => {
				const values = typography[ element ] ?? {};
				return (
					<ElementPanel
						key={ element }
						element={ element }
						title={ title }
						values={ values }
						fonts={ fonts }
						palette={ palette }
						set={ ( key, value ) =>
							onChange(
								withValue(
									typography,
									element,
									withValue( values, key, value )
								)
							)
						}
					/>
				);
			} ) }
		</div>
	);
}
