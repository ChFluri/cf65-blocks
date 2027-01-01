/**
 * Bedienelemente der gemeinsamen Style-Panels (Werte: includes/Styles/panels.json).
 */
import { PanelBody } from '@wordpress/components';
import { getBlockType } from '@wordpress/blocks';
import { __ } from '@wordpress/i18n';

import BorderStyleControl from '../../components/border-style-control';
import ChoiceControl from '../../components/choice-control';
import { ColorField } from '../../components/color-panel';
import { horizontalIcons, sideIcons } from '../../components/control-icons';
import { ShadowControl } from '../../components/effect-controls';
import SidesControl from '../../components/sides-control';
import ResponsiveLength from '../../components/responsive-length';
import { sideList } from '../../components/side-list';

/**
 * Aussen- und Innenabstand (Tab „Layout“).
 *
 * @param {Object}                  props
 * @param {string[]}                props.panels        Aktive Panels.
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element|null} Panel.
 */
export function SpacingPanel( { panels, attributes, setAttributes } ) {
	const props = { attributes, setAttributes };
	if ( ! panels.includes( 'margin' ) && ! panels.includes( 'padding' ) ) {
		return null;
	}
	const padding = panels.includes( 'padding' );
	return (
		<PanelBody
			title={
				padding
					? __( 'Abstände', 'cf65-blocks' )
					: __( 'Aussenabstand', 'cf65-blocks' )
			}
			initialOpen={ false }
		>
			{ padding && (
				<SidesControl
					{ ...props }
					label={ __( 'Innenabstand', 'cf65-blocks' ) }
					shared={ [
						{
							attribute: 'stylePaddingBlock',
							label: __( 'vertikal', 'cf65-blocks' ),
							icon: sideIcons.block,
						},
						{
							attribute: 'stylePaddingInline',
							label: __( 'horizontal', 'cf65-blocks' ),
							icon: sideIcons.inline,
						},
					] }
					sides={ sideList( 'stylePadding', {
						Top: 'stylePaddingBlock',
						Right: 'stylePaddingInline',
						Bottom: 'stylePaddingBlock',
						Left: 'stylePaddingInline',
					} ) }
				/>
			) }
			{ panels.includes( 'margin' ) && (
				<SidesControl
					{ ...props }
					label={ __( 'Aussenabstand', 'cf65-blocks' ) }
					sides={ sideList( 'styleMargin' ) }
					negative
				/>
			) }
		</PanelBody>
	);
}

const BLOCK_ALIGNS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{
		label: __( 'Links', 'cf65-blocks' ),
		value: '0 auto',
		icon: horizontalIcons.start,
	},
	{
		label: __( 'Mitte', 'cf65-blocks' ),
		value: 'auto',
		icon: horizontalIcons.center,
	},
	{
		label: __( 'Rechts', 'cf65-blocks' ),
		value: 'auto 0',
		icon: horizontalIcons.end,
	},
];

/**
 * Maximale Breite und Lage des Blocks (Tab „Layout“). Blöcke mit eigener
 * Breite zeigen es nur, wenn schon etwas gesetzt ist (z. B. aus Stackable).
 *
 * @param {Object}                  props
 * @param {string}                  props.name          Blockname.
 * @param {string[]}                props.panels        Aktive Panels.
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element|null} Panel.
 */
export function WidthPanel( { name, panels, attributes, setAttributes } ) {
	const { styleMaxWidth, styleBlockAlign } = attributes;
	const own = getBlockType( name )?.attributes.width?.type === 'object';
	if (
		! panels.includes( 'width' ) ||
		( own && ! styleMaxWidth && ! styleBlockAlign )
	) {
		return null;
	}
	return (
		<PanelBody
			title={ __( 'Blockbreite', 'cf65-blocks' ) }
			initialOpen={ false }
		>
			<ResponsiveLength
				attributes={ attributes }
				setAttributes={ setAttributes }
				attribute="styleMaxWidth"
				label={ __( 'Maximale Breite', 'cf65-blocks' ) }
			/>
			<ChoiceControl
				label={ __( 'Lage des Blocks', 'cf65-blocks' ) }
				value={ styleBlockAlign }
				options={ BLOCK_ALIGNS }
				onChange={ ( next ) =>
					setAttributes( { styleBlockAlign: next || undefined } )
				}
			/>
		</PanelBody>
	);
}

const BORDER_SIDES = sideList( 'styleBorderWidth', 'styleBorderWidth' );

const RADIUS_CORNERS = [
	[ 'TopLeft', __( 'oben links', 'cf65-blocks' ), sideIcons.topLeft ],
	[ 'TopRight', __( 'oben rechts', 'cf65-blocks' ), sideIcons.topRight ],
	[
		'BottomRight',
		__( 'unten rechts', 'cf65-blocks' ),
		sideIcons.bottomRight,
	],
	[ 'BottomLeft', __( 'unten links', 'cf65-blocks' ), sideIcons.bottomLeft ],
].map( ( [ name, label, icon ] ) => ( {
	attribute: `styleBorderRadius${ name }`,
	label,
	icon,
	shared: 'styleBorderRadius',
} ) );

/**
 * Rahmen, Eckenradius und Schatten.
 *
 * @param {Object}                  props
 * @param {string[]}                props.panels        Aktive Panels.
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element|null} Panel.
 */
export function BorderShadowPanel( { panels, attributes, setAttributes } ) {
	const border = panels.includes( 'border' );
	const shadow = panels.includes( 'shadow' );
	if ( ! border && ! shadow ) {
		return null;
	}
	let title = __( 'Rahmen & Schatten', 'cf65-blocks' );
	if ( ! shadow ) {
		title = __( 'Rahmen', 'cf65-blocks' );
	} else if ( ! border ) {
		title = __( 'Schatten', 'cf65-blocks' );
	}
	return (
		<PanelBody title={ title } initialOpen={ false }>
			{ border && (
				<>
					<BorderStyleControl
						value={ attributes.styleBorderStyle }
						onChange={ ( next ) =>
							setAttributes( { styleBorderStyle: next } )
						}
					/>
					<SidesControl
						label={ __( 'Rahmenbreite', 'cf65-blocks' ) }
						shared={ [
							{ attribute: 'styleBorderWidth', plain: true },
						] }
						sides={ BORDER_SIDES }
						maxPx={ 20 }
						attributes={ attributes }
						setAttributes={ ( next ) =>
							setAttributes( {
								...next,
								// Ohne Stil wäre eine Breite unsichtbar.
								...( ! attributes.styleBorderStyle &&
								Object.values( next ).some( Boolean )
									? { styleBorderStyle: 'solid' }
									: {} ),
							} )
						}
					/>
					<ColorField
						label={ __( 'Rahmenfarbe', 'cf65-blocks' ) }
						value={ attributes.styleBorderColor }
						onChange={ ( next ) =>
							setAttributes( { styleBorderColor: next } )
						}
						hover={ {
							value: attributes.styleBorderColorHover,
							onChange: ( next ) =>
								setAttributes( {
									styleBorderColorHover: next,
								} ),
						} }
					/>
					<SidesControl
						label={ __( 'Eckenradius', 'cf65-blocks' ) }
						shared={ [ { attribute: 'styleBorderRadius' } ] }
						sides={ RADIUS_CORNERS }
						responsive={ false }
						corners
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
				</>
			) }
			{ shadow && (
				<ShadowControl
					label={ __( 'Schatten', 'cf65-blocks' ) }
					attribute="styleShadow"
					attributes={ attributes }
					setAttributes={ setAttributes }
				/>
			) }
		</PanelBody>
	);
}
