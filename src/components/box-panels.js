/**
 * Gemeinsame Bedienelemente für Flächen (Button, Icon-Button, Icon-Form):
 * Hover-Effekt, Ecken, Rahmen und Schatten.
 */
import { PanelBody } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import BorderStyleControl from './border-style-control';
import ChoiceControl from './choice-control';
import { ColorField } from './color-panel';
import { sideIcons } from './control-icons';
import { ShadowControl } from './effect-controls';
import { sideList } from './side-list';
import SidesControl from './sides-control';

const HOVER_EFFECTS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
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
];

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @param {boolean}                 [props.none]        „Keiner“ anbieten (wenn der Standard selbst ein Effekt ist).
 * @return {Element} Auswahl des Hover-Effekts (Attribut `hoverEffect`).
 */
export function HoverEffectControl( {
	attributes,
	setAttributes,
	none = false,
} ) {
	return (
		<ChoiceControl
			label={ __( 'Hover-Effekt', 'cf65-blocks' ) }
			value={ attributes.hoverEffect }
			options={
				none
					? [
							HOVER_EFFECTS[ 0 ],
							{
								label: __( 'Keiner', 'cf65-blocks' ),
								value: 'none',
							},
							...HOVER_EFFECTS.slice( 1 ),
						]
					: HOVER_EFFECTS
			}
			onChange={ ( next ) => setAttributes( { hoverEffect: next } ) }
		/>
	);
}

/**
 * @param {Object}                  props
 * @param {string}                  [props.attribute]   Gemeinsames Attribut; Ecken hängen `TopLeft` usw. an.
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Eckenradius, gemeinsam oder pro Ecke.
 */
export function CornersControl( { attribute = 'borderRadius', ...props } ) {
	return (
		<SidesControl
			{ ...props }
			label={ __( 'Eckenradius', 'cf65-blocks' ) }
			shared={ [ { attribute } ] }
			sides={ CORNERS.map( ( [ name, label, icon ] ) => ( {
				attribute: attribute + name,
				label,
				icon,
				shared: attribute,
			} ) ) }
			responsive={ false }
			corners
		/>
	);
}

/**
 * @param {Object}                  props
 * @param {string}                  [props.prefix]      Vorsilbe der Attribute, z. B. `shape` für `shapeBorderWidth`.
 * @param {string}                  [props.title]       Titel des Panels.
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panel „Rahmen & Schatten“.
 */
export function BorderShadowPanel( {
	prefix = '',
	title = __( 'Rahmen & Schatten', 'cf65-blocks' ),
	attributes,
	setAttributes,
} ) {
	const props = { attributes, setAttributes };
	const border = prefix ? `${ prefix }Border` : 'border';
	const width = `${ border }Width`;
	const color = `${ border }Color`;
	const sides = sideList( width, width );
	return (
		<PanelBody title={ title } initialOpen={ false }>
			<BorderStyleControl
				value={ attributes[ `${ border }Style` ] }
				onChange={ ( next ) =>
					setAttributes( {
						[ `${ border }Style` ]: next,
						// Ohne Breite wäre der Rahmen unsichtbar.
						...( next &&
							next !== 'none' &&
							! attributes[ width ] &&
							! sides.some(
								( side ) => attributes[ side.attribute ]
							) && { [ width ]: { desktop: '1px' } } ),
					} )
				}
			/>
			<SidesControl
				{ ...props }
				label={ __( 'Rahmenbreite', 'cf65-blocks' ) }
				shared={ [ { attribute: width } ] }
				sides={ sides }
				maxPx={ 20 }
			/>
			<ColorField
				label={ __( 'Rahmenfarbe', 'cf65-blocks' ) }
				value={ attributes[ color ] }
				onChange={ ( next ) => setAttributes( { [ color ]: next } ) }
				hover={ {
					value: attributes[ `${ color }Hover` ],
					onChange: ( next ) =>
						setAttributes( { [ `${ color }Hover` ]: next } ),
				} }
			/>
			<ShadowControl
				{ ...props }
				attribute={ prefix ? `${ prefix }Shadow` : 'shadow' }
				label={ __( 'Schatten', 'cf65-blocks' ) }
			/>
		</PanelBody>
	);
}
