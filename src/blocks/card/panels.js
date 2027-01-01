/**
 * Seitenleiste der Karte (Tab Layout).
 */
import { PanelBody, SelectControl, ToggleControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import ChoiceControl from '../../components/choice-control';
import { horizontalIcons } from '../../components/control-icons';
import LinkPanel from '../../components/link-panel';
import {
	HORIZONTAL_OPTIONS,
	spreadOptions,
	TEXT_ALIGN_OPTIONS,
	VERTICAL_OPTIONS,
} from '../../components/options';
import ResponsiveLength from '../../components/responsive-length';
import ResponsiveSelect from '../../components/responsive-select';

const MEDIA_OPTIONS = [
	{ label: __( 'Im Inhalt', 'cf65-blocks' ), value: '' },
	{ label: __( 'Oben, bis an den Rand', 'cf65-blocks' ), value: 'top' },
	{ label: __( 'Unten, bis an den Rand', 'cf65-blocks' ), value: 'bottom' },
	{ label: __( 'Links neben dem Inhalt', 'cf65-blocks' ), value: 'left' },
	{ label: __( 'Rechts neben dem Inhalt', 'cf65-blocks' ), value: 'right' },
	{ label: __( 'Hinter dem Inhalt', 'cf65-blocks' ), value: 'cover' },
];

const ACROSS_OPTIONS = [
	...HORIZONTAL_OPTIONS,
	{
		label: __( 'Volle Breite', 'cf65-blocks' ),
		value: 'stretch',
		icon: horizontalIcons.stretch,
	},
];

const POSITION_OPTIONS = [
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
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @param {string}                  [props.postType]    Post-Typ aus dem Block-Kontext.
 * @param {boolean}                 props.hasImage      Ob die Karte ein Bild enthält.
 * @return {Element} Panels.
 */
export function LayoutPanels( {
	attributes,
	setAttributes,
	postType,
	hasImage,
} ) {
	const props = { attributes, setAttributes };
	const { mediaPosition } = attributes;
	const beside = [ 'left', 'right' ].includes( mediaPosition );
	return (
		<>
			<PanelBody title={ __( 'Karte', 'cf65-blocks' ) }>
				<ResponsiveLength
					{ ...props }
					attribute="minHeight"
					label={ __( 'Mindesthöhe', 'cf65-blocks' ) }
				/>
				<ResponsiveLength
					{ ...props }
					attribute="gap"
					label={ __( 'Abstand zwischen Elementen', 'cf65-blocks' ) }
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
				<ResponsiveSelect
					{ ...props }
					attribute="verticalAlign"
					label={ __( 'Vertikale Ausrichtung', 'cf65-blocks' ) }
					options={ [
						...VERTICAL_OPTIONS,
						...spreadOptions( 'vertical' ),
					] }
				/>
				<ResponsiveLength
					{ ...props }
					attribute="contentWidth"
					label={ __( 'Maximale Inhaltsbreite', 'cf65-blocks' ) }
				/>
				{ attributes.contentWidth && (
					<ChoiceControl
						label={ __( 'Lage des Inhalts', 'cf65-blocks' ) }
						value={ attributes.contentPosition }
						options={ POSITION_OPTIONS }
						onChange={ ( next ) =>
							setAttributes( { contentPosition: next } )
						}
					/>
				) }
				{ ! beside && (
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'Letzten Block nach unten',
							'cf65-blocks'
						) }
						help={ __(
							'Zum Beispiel Buttons in gleich hohen Karten auf einer Linie.',
							'cf65-blocks'
						) }
						checked={ attributes.lastToEnd === 'auto' }
						onChange={ ( checked ) =>
							setAttributes( {
								lastToEnd: checked ? 'auto' : undefined,
							} )
						}
					/>
				) }
			</PanelBody>
			<PanelBody
				title={ __( 'Bild der Karte', 'cf65-blocks' ) }
				initialOpen={ false }
			>
				<SelectControl
					__nextHasNoMarginBottom
					__next40pxDefaultSize
					label={ __( 'Lage des Bildes', 'cf65-blocks' ) }
					help={
						hasImage
							? __(
									'Gilt für das erste Bild in der Karte. Zuschnitt, Zoom und Farbschicht stehen beim Bild selbst.',
									'cf65-blocks'
								)
							: __(
									'Die Karte enthält noch kein Bild. Füge einen Block „Bild“ ein.',
									'cf65-blocks'
								)
					}
					value={ mediaPosition ?? '' }
					options={ MEDIA_OPTIONS }
					onChange={ ( next ) =>
						setAttributes( { mediaPosition: next || undefined } )
					}
				/>
				{ beside && (
					<>
						<ResponsiveLength
							{ ...props }
							attribute="mediaWidth"
							label={ __( 'Breite des Bildes', 'cf65-blocks' ) }
						/>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __(
								'Auf dem Handy untereinander',
								'cf65-blocks'
							) }
							checked={ attributes.mediaStack !== false }
							onChange={ ( next ) =>
								setAttributes( { mediaStack: next } )
							}
						/>
					</>
				) }
				<ToggleControl
					__nextHasNoMarginBottom
					label={ __(
						'Hover des Bildes gilt für die ganze Karte',
						'cf65-blocks'
					) }
					help={ __(
						'Zoom, Filter und Farbschicht des Bildes reagieren, sobald die Maus über der Karte ist.',
						'cf65-blocks'
					) }
					checked={ attributes.mediaHover === true }
					onChange={ ( next ) =>
						setAttributes( { mediaHover: next } )
					}
				/>
			</PanelBody>
			<LinkPanel
				{ ...props }
				postType={ postType }
				labelAttribute="linkLabel"
				help={ __(
					'Die ganze Karte wird anklickbar. Buttons und Links darin behalten ihr eigenes Ziel.',
					'cf65-blocks'
				) }
				warning={
					! attributes.linkLabel?.trim()
						? __(
								'Ohne Beschriftung ist der Link für Screenreader nicht verständlich.',
								'cf65-blocks'
							)
						: undefined
				}
			/>
		</>
	);
}
