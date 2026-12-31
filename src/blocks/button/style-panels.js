/**
 * Einstellungen des Buttons: Icon, Verlauf, Form, Rahmen und Schatten.
 */
import { PanelBody } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import BorderStyleControl from '../../components/border-style-control';
import ChoiceControl from '../../components/choice-control';
import { ColorField } from '../../components/color-panel';
import { sideIcons } from '../../components/control-icons';
import { ShadowControl } from '../../components/effect-controls';
import LengthControl from '../../components/length-control';
import NumberSlider from '../../components/number-slider';
import ResponsiveLength from '../../components/responsive-length';
import { sideList } from '../../components/side-list';
import SidesControl from '../../components/sides-control';
import IconPicker from '../../icons/icon-picker';

const STANDARD = { label: __( 'Standard', 'cf65-blocks' ), value: '' };

const ICON_POSITIONS = [
	STANDARD,
	{
		label: __( 'Vor dem Text', 'cf65-blocks' ),
		value: 'row',
		icon: sideIcons.left,
	},
	{
		label: __( 'Nach dem Text', 'cf65-blocks' ),
		value: 'row-reverse',
		icon: sideIcons.right,
	},
];

const HOVER_EFFECTS = [
	STANDARD,
	{ label: __( 'Anheben', 'cf65-blocks' ), value: 'translateY(-4px)' },
	{ label: __( 'Stark anheben', 'cf65-blocks' ), value: 'translateY(-8px)' },
	{ label: __( 'Absenken', 'cf65-blocks' ), value: 'translateY(4px)' },
	{ label: __( 'Vergrössern', 'cf65-blocks' ), value: 'scale(1.05)' },
	{ label: __( 'Verkleinern', 'cf65-blocks' ), value: 'scale(.95)' },
];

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

const BORDER_SIDES = sideList( 'borderWidth', 'borderWidth' );
const BORDER_WIDTHS = [
	'borderWidth',
	...BORDER_SIDES.map( ( side ) => side.attribute ),
];

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panel „Icon“.
 */
export function IconPanel( { attributes, setAttributes } ) {
	const set = ( attribute ) => ( next ) =>
		setAttributes( { [ attribute ]: next } );
	return (
		<PanelBody title={ __( 'Icon', 'cf65-blocks' ) } initialOpen={ false }>
			<IconPicker
				label={ __( 'Icon', 'cf65-blocks' ) }
				value={ attributes.icon }
				onChange={ set( 'icon' ) }
				allowReset
			/>
			{ attributes.icon && (
				<>
					<ChoiceControl
						label={ __( 'Icon-Position', 'cf65-blocks' ) }
						value={ attributes.iconPosition }
						options={ ICON_POSITIONS }
						onChange={ set( 'iconPosition' ) }
					/>
					<ResponsiveLength
						attributes={ attributes }
						setAttributes={ setAttributes }
						attribute="iconSize"
						label={ __( 'Icon-Grösse', 'cf65-blocks' ) }
					/>
					<LengthControl
						label={ __( 'Abstand zum Text', 'cf65-blocks' ) }
						value={ attributes.iconGap }
						onChange={ set( 'iconGap' ) }
					/>
					<ColorField
						label={ __( 'Icon-Farbe', 'cf65-blocks' ) }
						value={ attributes.iconColor }
						onChange={ set( 'iconColor' ) }
						hover={ {
							value: attributes.iconColorHover,
							onChange: set( 'iconColorHover' ),
						} }
					/>
				</>
			) }
		</PanelBody>
	);
}

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Zweite Hintergrundfarbe und Winkel.
 */
export function GradientFields( { attributes, setAttributes } ) {
	const { backgroundColor2, backgroundColor2Hover, backgroundAngle } =
		attributes;
	return (
		<>
			<ColorField
				label={ __(
					'Zweite Hintergrundfarbe (Verlauf)',
					'cf65-blocks'
				) }
				value={ backgroundColor2 }
				onChange={ ( next ) =>
					setAttributes( { backgroundColor2: next } )
				}
				hover={ {
					value: backgroundColor2Hover,
					onChange: ( next ) =>
						setAttributes( { backgroundColor2Hover: next } ),
				} }
			/>
			{ ( backgroundColor2 || backgroundColor2Hover ) && (
				<NumberSlider
					label={ __( 'Winkel (Grad)', 'cf65-blocks' ) }
					value={ backgroundAngle?.replace( 'deg', '' ) }
					onChange={ ( next ) =>
						setAttributes( {
							backgroundAngle: next && `${ next }deg`,
						} )
					}
					fallback={ 90 }
					min={ 0 }
					max={ 360 }
					step={ 15 }
				/>
			) }
		</>
	);
}

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panels „Abstände & Form“ und „Rahmen & Schatten“.
 */
export default function ButtonStylePanels( { attributes, setAttributes } ) {
	const props = { attributes, setAttributes };
	const set = ( attribute ) => ( next ) =>
		setAttributes( { [ attribute ]: next } );
	return (
		<>
			<PanelBody title={ __( 'Abstände & Form', 'cf65-blocks' ) }>
				<SidesControl
					{ ...props }
					label={ __( 'Innenabstand', 'cf65-blocks' ) }
					shared={ [
						{
							attribute: 'paddingBlock',
							label: __( 'vertikal', 'cf65-blocks' ),
							icon: sideIcons.block,
						},
						{
							attribute: 'paddingInline',
							label: __( 'horizontal', 'cf65-blocks' ),
							icon: sideIcons.inline,
						},
					] }
					sides={ sideList( 'padding', {
						Top: 'paddingBlock',
						Right: 'paddingInline',
						Bottom: 'paddingBlock',
						Left: 'paddingInline',
					} ) }
				/>
				<SidesControl
					{ ...props }
					label={ __( 'Eckenradius', 'cf65-blocks' ) }
					shared={ [ { attribute: 'borderRadius' } ] }
					sides={ CORNERS }
					responsive={ false }
					corners
				/>
				<ResponsiveLength
					{ ...props }
					attribute="width"
					label={ __( 'Breite', 'cf65-blocks' ) }
				/>
				<ChoiceControl
					label={ __( 'Hover-Effekt', 'cf65-blocks' ) }
					value={ attributes.hoverEffect }
					options={ HOVER_EFFECTS }
					onChange={ set( 'hoverEffect' ) }
				/>
			</PanelBody>
			<PanelBody
				title={ __( 'Rahmen & Schatten', 'cf65-blocks' ) }
				initialOpen={ false }
			>
				<BorderStyleControl
					value={ attributes.borderStyle }
					onChange={ ( next ) =>
						setAttributes( {
							borderStyle: next,
							// Ohne Breite wäre der Rahmen unsichtbar.
							...( next &&
								next !== 'none' &&
								! BORDER_WIDTHS.some(
									( name ) => attributes[ name ]
								) && { borderWidth: { desktop: '1px' } } ),
						} )
					}
				/>
				<SidesControl
					{ ...props }
					label={ __( 'Rahmenbreite', 'cf65-blocks' ) }
					shared={ [ { attribute: 'borderWidth' } ] }
					sides={ BORDER_SIDES }
					maxPx={ 20 }
				/>
				<ColorField
					label={ __( 'Rahmenfarbe', 'cf65-blocks' ) }
					value={ attributes.borderColor }
					onChange={ set( 'borderColor' ) }
					hover={ {
						value: attributes.borderColorHover,
						onChange: set( 'borderColorHover' ),
					} }
				/>
				<ShadowControl
					{ ...props }
					attribute="shadow"
					label={ __( 'Schatten', 'cf65-blocks' ) }
				/>
			</PanelBody>
		</>
	);
}
