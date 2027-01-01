/**
 * Seitenleiste des Heros.
 */
import { PanelBody } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import { BorderShadowPanel, CornersControl } from '../../components/box-panels';
import ColorPanel, { ColorField } from '../../components/color-panel';
import { horizontalIcons, sideIcons } from '../../components/control-icons';
import { OverlayPanel } from '../../components/image-panels';
import LinkPanel from '../../components/link-panel';
import {
	HORIZONTAL_OPTIONS,
	TEXT_ALIGN_OPTIONS,
	VERTICAL_OPTIONS,
} from '../../components/options';
import ResponsiveLength from '../../components/responsive-length';
import ResponsiveSelect from '../../components/responsive-select';
import { sideList } from '../../components/side-list';
import SidesControl from '../../components/sides-control';

const ACROSS_OPTIONS = [
	...HORIZONTAL_OPTIONS,
	{
		label: __( 'Volle Breite', 'cf65-blocks' ),
		value: 'stretch',
		icon: horizontalIcons.stretch,
	},
];

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @param {string}                  [props.postType]    Post-Typ aus dem Block-Kontext.
 * @return {Element} Panels im Tab „Layout“.
 */
export function LayoutPanels( { attributes, setAttributes, postType } ) {
	const props = { attributes, setAttributes };
	return (
		<>
			<PanelBody title={ __( 'Hero', 'cf65-blocks' ) }>
				<ResponsiveLength
					{ ...props }
					attribute="minHeight"
					label={ __( 'Mindesthöhe', 'cf65-blocks' ) }
				/>
				<ResponsiveLength
					{ ...props }
					attribute="contentWidth"
					label={ __( 'Maximale Inhaltsbreite', 'cf65-blocks' ) }
				/>
				<ResponsiveSelect
					{ ...props }
					attribute="verticalAlign"
					label={ __( 'Inhalt vertikal', 'cf65-blocks' ) }
					options={ VERTICAL_OPTIONS }
				/>
				<ResponsiveSelect
					{ ...props }
					attribute="horizontalAlign"
					label={ __( 'Inhalt horizontal', 'cf65-blocks' ) }
					options={ HORIZONTAL_OPTIONS }
				/>
				<ResponsiveSelect
					{ ...props }
					attribute="textAlign"
					label={ __( 'Textausrichtung', 'cf65-blocks' ) }
					options={ TEXT_ALIGN_OPTIONS }
				/>
				<ResponsiveSelect
					{ ...props }
					attribute="alignItems"
					label={ __( 'Blöcke waagrecht', 'cf65-blocks' ) }
					options={ ACROSS_OPTIONS }
				/>
				<ResponsiveLength
					{ ...props }
					attribute="gap"
					label={ __( 'Abstand zwischen Elementen', 'cf65-blocks' ) }
				/>
			</PanelBody>
			<LinkPanel
				{ ...props }
				postType={ postType }
				labelAttribute="linkLabel"
				help={ __(
					'Gilt für den ganzen Hero. Buttons und Links darin behalten ihr eigenes Ziel.',
					'cf65-blocks'
				) }
			/>
		</>
	);
}

/**
 * Textfarbe, Farbschicht und der Inhalt als Box mit eigenem Hintergrund.
 *
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panels im Tab „Style“.
 */
export function StylePanels( { attributes, setAttributes } ) {
	const props = { attributes, setAttributes };
	const color = ( attribute ) => ( {
		value: attributes[ attribute ],
		onChange: ( next ) => setAttributes( { [ attribute ]: next } ),
	} );
	return (
		<>
			<ColorPanel
				title={ __( 'Farben', 'cf65-blocks' ) }
				colorSettings={ [
					{
						label: __( 'Text', 'cf65-blocks' ),
						...color( 'textColor' ),
						hover: color( 'textColorHover' ),
					},
				] }
			/>
			<OverlayPanel { ...props } />
			<PanelBody
				title={ __( 'Inhalt als Box', 'cf65-blocks' ) }
				initialOpen={ false }
			>
				<ColorField
					label={ __( 'Hintergrund', 'cf65-blocks' ) }
					{ ...color( 'contentBackground' ) }
					hover={ color( 'contentBackgroundHover' ) }
				/>
				<SidesControl
					{ ...props }
					label={ __( 'Innenabstand', 'cf65-blocks' ) }
					shared={ [
						{
							attribute: 'contentPaddingBlock',
							label: __( 'vertikal', 'cf65-blocks' ),
							icon: sideIcons.block,
						},
						{
							attribute: 'contentPaddingInline',
							label: __( 'horizontal', 'cf65-blocks' ),
							icon: sideIcons.inline,
						},
					] }
					sides={ sideList( 'contentPadding', {
						Top: 'contentPaddingBlock',
						Right: 'contentPaddingInline',
						Bottom: 'contentPaddingBlock',
						Left: 'contentPaddingInline',
					} ) }
				/>
				<CornersControl { ...props } attribute="contentBorderRadius" />
			</PanelBody>
			<BorderShadowPanel
				{ ...props }
				prefix="content"
				title={ __( 'Rahmen & Schatten der Box', 'cf65-blocks' ) }
			/>
		</>
	);
}
