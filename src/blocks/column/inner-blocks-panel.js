/**
 * Panel „Inhalt der Spalte“ bzw. „Inhalt der Folie“: Anordnung, Ausrichtung und Abstand der Blöcke.
 *
 * `justifyContent` und `alignItems` sind die CSS-Achsen. Welche davon
 * waagrecht wirkt, hängt von der Anordnung ab; beim Umschalten tauschen
 * die Werte die Plätze, damit „waagrecht“ waagrecht bleibt.
 */
import { PanelBody, ToggleControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import ChoiceControl from '../../components/choice-control';
import {
	directionIcons,
	horizontalIcons,
	verticalIcons,
} from '../../components/control-icons';
import {
	HORIZONTAL_OPTIONS,
	spreadOptions,
	VERTICAL_OPTIONS,
} from '../../components/options';
import ResponsiveLength from '../../components/responsive-length';
import ResponsiveSelect from '../../components/responsive-select';
import { changeDirection } from './direction';

const DIRECTION_OPTIONS = [
	{
		label: __( 'Untereinander', 'cf65-blocks' ),
		value: 'column',
		icon: directionIcons.column,
	},
	{
		label: __( 'Nebeneinander', 'cf65-blocks' ),
		value: 'row',
		icon: directionIcons.row,
	},
];

const stretch = ( label, icon ) => ( { label, value: 'stretch', icon } );

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @param {string}                  [props.title]       Titel des Panels.
 * @return {Element} Panel.
 */
export default function InnerBlocksPanel( {
	attributes,
	setAttributes,
	title = __( 'Inhalt der Spalte', 'cf65-blocks' ),
} ) {
	const props = { attributes, setAttributes };
	const isRow = attributes.innerDirection === 'row';
	return (
		<PanelBody title={ title } initialOpen={ false }>
			<ChoiceControl
				label={ __( 'Anordnung', 'cf65-blocks' ) }
				value={ attributes.innerDirection }
				options={ DIRECTION_OPTIONS }
				onChange={ ( next ) =>
					setAttributes( changeDirection( attributes, next ) )
				}
			/>
			<ResponsiveSelect
				{ ...props }
				attribute={ isRow ? 'justifyContent' : 'alignItems' }
				label={ __( 'Blöcke waagrecht', 'cf65-blocks' ) }
				options={ [
					...HORIZONTAL_OPTIONS,
					...( isRow
						? spreadOptions( 'horizontal' )
						: [
								stretch(
									__( 'Volle Breite', 'cf65-blocks' ),
									horizontalIcons.stretch
								),
							] ),
				] }
			/>
			<ResponsiveSelect
				{ ...props }
				attribute={ isRow ? 'alignItems' : 'justifyContent' }
				label={ __( 'Blöcke senkrecht', 'cf65-blocks' ) }
				options={ [
					...VERTICAL_OPTIONS,
					...( isRow
						? [
								stretch(
									__( 'Gleich hoch', 'cf65-blocks' ),
									verticalIcons.stretch
								),
							]
						: spreadOptions( 'vertical' ) ),
				] }
			/>
			<p className="components-base-control__help">
				{ __(
					'Senkrecht wirkt nur, wenn mehr Höhe da ist, als der Inhalt braucht, z. B. durch eine Mindesthöhe.',
					'cf65-blocks'
				) }
			</p>
			<ResponsiveLength
				{ ...props }
				attribute="innerGap"
				label={ __( 'Abstand der Blöcke', 'cf65-blocks' ) }
			/>
			{ ! isRow && (
				<>
					<ResponsiveLength
						{ ...props }
						attribute="contentWidth"
						label={ __( 'Maximale Inhaltsbreite', 'cf65-blocks' ) }
					/>
					{ attributes.contentWidth && (
						<ChoiceControl
							label={ __( 'Lage des Inhalts', 'cf65-blocks' ) }
							value={ attributes.contentPosition }
							options={ [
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
							] }
							onChange={ ( next ) =>
								setAttributes( { contentPosition: next } )
							}
						/>
					) }
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'Letzten Block nach unten',
							'cf65-blocks'
						) }
						help={ __(
							'Zum Beispiel Buttons in gleich hohen Spalten auf einer Linie.',
							'cf65-blocks'
						) }
						checked={ attributes.lastToEnd === 'auto' }
						onChange={ ( checked ) =>
							setAttributes( {
								lastToEnd: checked ? 'auto' : undefined,
							} )
						}
					/>
				</>
			) }
		</PanelBody>
	);
}
