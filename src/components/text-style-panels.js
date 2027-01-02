/**
 * Gemeinsame Inspector-Panels für Textblöcke (Heading, Text, …):
 * responsive Ausrichtung, responsive Schriftgrösse, Text- und Hover-Farbe.
 *
 * Erwartet die Attribute `textAlign`, `fontSize`, `fontWeight`, `textColor`,
 * `textColorHover` (siehe `supports.cf65.styles` im jeweiligen block.json);
 * `TextStylePanels` dazu alle aus `TEXT_STYLES`.
 */
import { PanelBody, SelectControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import ColorPanel from './color-panel';
import { textAlignIcons } from './control-icons';
import ChoiceControl from './choice-control';
import { ShadowControl } from './effect-controls';
import GradientFields from './gradient-fields';
import LengthControl from './length-control';
import ResponsiveLength from './responsive-length';
import ResponsiveNumber from './responsive-number';
import ResponsiveSelect from './responsive-select';

const ALIGN_OPTIONS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{
		label: __( 'Links', 'cf65-blocks' ),
		value: 'left',
		icon: textAlignIcons.left,
	},
	{
		label: __( 'Zentriert', 'cf65-blocks' ),
		value: 'center',
		icon: textAlignIcons.center,
	},
	{
		label: __( 'Rechts', 'cf65-blocks' ),
		value: 'right',
		icon: textAlignIcons.right,
	},
	{
		label: __( 'Blocksatz', 'cf65-blocks' ),
		value: 'justify',
		icon: textAlignIcons.justify,
	},
];

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Block-Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @param {boolean}                 [props.justify]     Blocksatz anbieten (Standard: ja).
 * @param {string}                  [props.label]       Beschriftung.
 * @return {Element} Panel.
 */
export function AlignmentPanel( {
	attributes,
	setAttributes,
	justify = true,
	label = __( 'Textausrichtung', 'cf65-blocks' ),
} ) {
	const options = justify
		? ALIGN_OPTIONS
		: ALIGN_OPTIONS.filter( ( option ) => option.value !== 'justify' );
	return (
		<PanelBody title={ __( 'Ausrichtung', 'cf65-blocks' ) }>
			<ResponsiveSelect
				attributes={ attributes }
				setAttributes={ setAttributes }
				attribute="textAlign"
				label={ label }
				options={ options }
			/>
		</PanelBody>
	);
}

export const WEIGHT_OPTIONS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{ label: __( '100 – Haarfein', 'cf65-blocks' ), value: '100' },
	{ label: __( '200 – Extraleicht', 'cf65-blocks' ), value: '200' },
	{ label: __( '300 – Leicht', 'cf65-blocks' ), value: '300' },
	{ label: __( '400 – Normal', 'cf65-blocks' ), value: '400' },
	{ label: __( '500 – Medium', 'cf65-blocks' ), value: '500' },
	{ label: __( '600 – Halbfett', 'cf65-blocks' ), value: '600' },
	{ label: __( '700 – Fett', 'cf65-blocks' ), value: '700' },
	{ label: __( '800 – Extrafett', 'cf65-blocks' ), value: '800' },
	{ label: __( '900 – Schwarz', 'cf65-blocks' ), value: '900' },
];

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Block-Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @param {Array}                   [props.extraColors] Weitere Einträge für PanelColorSettings.
 * @param {Element}                 [props.typography]  Weitere Bedienelemente im Panel „Typografie“.
 * @param {Element}                 [props.children]    Weitere Bedienelemente im Panel „Farben“.
 * @return {Element} Panels.
 */
export function TypographyColorPanels( {
	attributes,
	setAttributes,
	extraColors = [],
	typography,
	children,
} ) {
	return (
		<>
			<PanelBody title={ __( 'Typografie', 'cf65-blocks' ) }>
				<ResponsiveLength
					attributes={ attributes }
					setAttributes={ setAttributes }
					attribute="fontSize"
					label={ __( 'Schriftgrösse', 'cf65-blocks' ) }
				/>
				<SelectControl
					__nextHasNoMarginBottom
					__next40pxDefaultSize
					label={ __( 'Schriftstärke', 'cf65-blocks' ) }
					value={ attributes.fontWeight ?? '' }
					options={ WEIGHT_OPTIONS }
					onChange={ ( next ) =>
						setAttributes( { fontWeight: next || undefined } )
					}
				/>
				{ typography }
			</PanelBody>
			<ColorPanel
				title={ __( 'Farben', 'cf65-blocks' ) }
				colorSettings={ [
					{
						label: __( 'Text', 'cf65-blocks' ),
						value: attributes.textColor,
						onChange: ( next ) =>
							setAttributes( { textColor: next } ),
						hover: {
							value: attributes.textColorHover,
							onChange: ( next ) =>
								setAttributes( { textColorHover: next } ),
						},
					},
					...extraColors,
				] }
			>
				{ children }
			</ColorPanel>
		</>
	);
}

const STANDARD = { label: __( 'Standard', 'cf65-blocks' ), value: '' };

const TRANSFORM_OPTIONS = [
	STANDARD,
	{ label: __( 'Normal', 'cf65-blocks' ), value: 'none' },
	{ label: __( 'GROSSBUCHSTABEN', 'cf65-blocks' ), value: 'uppercase' },
	{ label: __( 'kleinbuchstaben', 'cf65-blocks' ), value: 'lowercase' },
	{ label: __( 'Wortanfänge Gross', 'cf65-blocks' ), value: 'capitalize' },
];

const STYLE_OPTIONS = [
	STANDARD,
	{ label: __( 'Normal', 'cf65-blocks' ), value: 'normal' },
	{ label: __( 'Kursiv', 'cf65-blocks' ), value: 'italic' },
];

const DECORATION_OPTIONS = [
	STANDARD,
	{ label: __( 'Keine', 'cf65-blocks' ), value: 'none' },
	{ label: __( 'Unterstrichen', 'cf65-blocks' ), value: 'underline' },
	{ label: __( 'Durchgestrichen', 'cf65-blocks' ), value: 'line-through' },
	{ label: __( 'Linie oben', 'cf65-blocks' ), value: 'overline' },
];

/**
 * Schriftart, Buchstabenabstand, Gross-/Kleinschreibung und Schriftstil
 * (`fontFamily`, `letterSpacing`, `textTransform`, `fontStyle`).
 *
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Block-Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @param {Element}                 [props.children]    Felder nach der Schriftart.
 * @return {Element} Felder.
 */
export function FontFields( { attributes, setAttributes, children } ) {
	const set = ( attribute ) => ( next ) =>
		setAttributes( { [ attribute ]: next || undefined } );
	const choice = ( attribute, label, options ) => (
		<ChoiceControl
			label={ label }
			value={ attributes[ attribute ] }
			options={ options }
			onChange={ set( attribute ) }
		/>
	);
	return (
		<>
			{ choice( 'fontFamily', __( 'Schriftart', 'cf65-blocks' ), [
				STANDARD,
				...( window.cf65BlocksConfig?.fonts ?? [] ),
			] ) }
			{ children }
			<LengthControl
				label={ __( 'Buchstabenabstand', 'cf65-blocks' ) }
				value={ attributes.letterSpacing }
				onChange={ set( 'letterSpacing' ) }
				units={ [ 'px', 'em', 'rem' ] }
				maxPx={ 20 }
				negative
			/>
			{ choice(
				'textTransform',
				__( 'Gross-/Kleinschreibung', 'cf65-blocks' ),
				TRANSFORM_OPTIONS
			) }
			{ choice(
				'fontStyle',
				__( 'Schriftstil', 'cf65-blocks' ),
				STYLE_OPTIONS
			) }
		</>
	);
}

/**
 * Typografie und Farben für Text, Überschrift und Untertitel.
 *
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Block-Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @param {Array}                   [props.extraColors] Weitere Farbfelder.
 * @param {number}                  [props.lineHeight]  Zeilenhöhe, die ohne Angabe gilt.
 * @return {Element} Panels.
 */
export function TextStylePanels( {
	attributes,
	setAttributes,
	extraColors,
	lineHeight = 1.5,
} ) {
	const props = { attributes, setAttributes };
	return (
		<TypographyColorPanels
			{ ...props }
			extraColors={ extraColors }
			typography={
				<>
					<FontFields { ...props }>
						<ResponsiveNumber
							{ ...props }
							attribute="lineHeight"
							label={ __( 'Zeilenhöhe', 'cf65-blocks' ) }
							fallback={ lineHeight }
							min={ 0.5 }
							max={ 3 }
							step={ 0.05 }
						/>
					</FontFields>
					<ChoiceControl
						label={ __( 'Linie', 'cf65-blocks' ) }
						value={ attributes.textDecoration }
						options={ DECORATION_OPTIONS }
						onChange={ ( next ) =>
							setAttributes( {
								textDecoration: next || undefined,
							} )
						}
					/>
				</>
			}
		>
			<GradientFields
				{ ...props }
				label={ __( 'Zweite Textfarbe (Verlauf)', 'cf65-blocks' ) }
				colorAttribute="textColor2"
				angleAttribute="textGradientAngle"
			/>
			<ShadowControl
				{ ...props }
				attribute="textShadow"
				label={ __( 'Textschatten', 'cf65-blocks' ) }
				text
			/>
		</TypographyColorPanels>
	);
}

/**
 * Typografie eines einzelnen Textteils, z. B. der Quelle eines Zitats. Die
 * Attribute heissen `<part>Size`, `<part>Weight`, `<part>Font`,
 * `<part>LineHeight`, `<part>Spacing`, `<part>Transform` und `<part>Style`.
 *
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Block-Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @param {string}                  props.title         Titel des Panels.
 * @param {string}                  props.part          Anfang der Attributnamen.
 * @param {string}                  [props.size]        Abweichender Name für die Schriftgrösse.
 * @param {number}                  [props.lineHeight]  Zeilenhöhe, die ohne Angabe gilt.
 * @return {Element} Panel.
 */
export function PartTypographyPanel( {
	attributes,
	setAttributes,
	title,
	part,
	size = `${ part }Size`,
	lineHeight = 1.5,
} ) {
	const props = { attributes, setAttributes };
	const choice = ( name, label, options ) => (
		<ChoiceControl
			label={ label }
			value={ attributes[ part + name ] }
			options={ options }
			onChange={ ( next ) =>
				setAttributes( { [ part + name ]: next || undefined } )
			}
		/>
	);
	return (
		<PanelBody title={ title }>
			<ResponsiveLength
				{ ...props }
				attribute={ size }
				label={ __( 'Schriftgrösse', 'cf65-blocks' ) }
			/>
			{ choice(
				'Weight',
				__( 'Schriftstärke', 'cf65-blocks' ),
				WEIGHT_OPTIONS
			) }
			{ choice( 'Font', __( 'Schriftart', 'cf65-blocks' ), [
				STANDARD,
				...( window.cf65BlocksConfig?.fonts ?? [] ),
			] ) }
			<ResponsiveNumber
				{ ...props }
				attribute={ `${ part }LineHeight` }
				label={ __( 'Zeilenhöhe', 'cf65-blocks' ) }
				fallback={ lineHeight }
				min={ 0.5 }
				max={ 3 }
				step={ 0.05 }
			/>
			<LengthControl
				label={ __( 'Buchstabenabstand', 'cf65-blocks' ) }
				value={ attributes[ `${ part }Spacing` ] }
				onChange={ ( next ) =>
					setAttributes( {
						[ `${ part }Spacing` ]: next || undefined,
					} )
				}
				units={ [ 'px', 'em', 'rem' ] }
				maxPx={ 20 }
				negative
			/>
			{ choice(
				'Transform',
				__( 'Gross-/Kleinschreibung', 'cf65-blocks' ),
				TRANSFORM_OPTIONS
			) }
			{ choice(
				'Style',
				__( 'Schriftstil', 'cf65-blocks' ),
				STYLE_OPTIONS
			) }
		</PanelBody>
	);
}
