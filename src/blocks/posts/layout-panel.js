/**
 * Inspector: Darstellung (Layout, Elemente, Raster).
 */
import {
	Button,
	CheckboxControl,
	Flex,
	FlexBlock,
	PanelBody,
	RangeControl,
	SelectControl,
	TextControl,
} from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';

import ResponsiveLength from '../../components/responsive-length';
import ResponsiveSelect from '../../components/responsive-select';
import { TitleLevelControl } from '../../components/title-level';
import { ELEMENTS, moveElement, safeElements, toggleElement } from './query';

const LABELS = {
	image: __( 'Beitragsbild', 'cf65-blocks' ),
	title: __( 'Titel', 'cf65-blocks' ),
	date: __( 'Datum', 'cf65-blocks' ),
	author: __( 'Autor', 'cf65-blocks' ),
	terms: __( 'Kategorien', 'cf65-blocks' ),
	comments: __( 'Anzahl Kommentare', 'cf65-blocks' ),
	excerpt: __( 'Auszug', 'cf65-blocks' ),
	button: __( 'Button', 'cf65-blocks' ),
};

const LAYOUTS = [
	{ label: __( 'Karte', 'cf65-blocks' ), value: 'card' },
	{ label: __( 'Liste (Bild links)', 'cf65-blocks' ), value: 'list' },
	{ label: __( 'Eigenes Item-Template', 'cf65-blocks' ), value: 'template' },
];

const COLUMN_OPTIONS = [
	{
		label: __(
			'Standard (Desktop 3, Tablet wie Desktop, Mobil 1)',
			'cf65-blocks'
		),
		value: '',
	},
	...[ '1', '2', '3', '4', '5', '6' ].map( ( value ) => ( {
		/* translators: %s: Anzahl Spalten. */
		label: sprintf( __( '%s Spalten', 'cf65-blocks' ), value ),
		value,
	} ) ),
];

const IMAGE_SIZES = [
	{ label: __( 'Vorschaubild', 'cf65-blocks' ), value: 'thumbnail' },
	{ label: __( 'Mittel', 'cf65-blocks' ), value: 'medium' },
	{ label: __( 'Mittelgross', 'cf65-blocks' ), value: 'medium_large' },
	{ label: __( 'Gross', 'cf65-blocks' ), value: 'large' },
	{ label: __( 'Original', 'cf65-blocks' ), value: 'full' },
];

/**
 * Elemente ein-/ausblenden und ordnen.
 *
 * @param {Object}                   props
 * @param {unknown}                  props.value    Attribut `elements`.
 * @param {(next: string[]) => void} props.onChange Setter.
 * @return {Element} Liste.
 */
function ElementsControl( { value, onChange } ) {
	const visible = safeElements( value );
	const ordered = [
		...visible,
		...ELEMENTS.filter( ( element ) => ! visible.includes( element ) ),
	];

	return (
		<fieldset className="cf65-posts-elements">
			<legend>{ __( 'Elemente und Reihenfolge', 'cf65-blocks' ) }</legend>
			{ ordered.map( ( element ) => {
				const index = visible.indexOf( element );
				return (
					<Flex key={ element } align="center">
						<FlexBlock>
							<CheckboxControl
								__nextHasNoMarginBottom
								label={ LABELS[ element ] }
								checked={ index >= 0 }
								onChange={ ( next ) =>
									onChange(
										toggleElement( value, element, next )
									)
								}
							/>
						</FlexBlock>
						<Button
							size="small"
							icon="arrow-up-alt2"
							label={ sprintf(
								/* translators: %s: Element. */
								__( '%s nach oben', 'cf65-blocks' ),
								LABELS[ element ]
							) }
							disabled={ index <= 0 }
							accessibleWhenDisabled
							onClick={ () =>
								onChange( moveElement( value, element, -1 ) )
							}
						/>
						<Button
							size="small"
							icon="arrow-down-alt2"
							label={ sprintf(
								/* translators: %s: Element. */
								__( '%s nach unten', 'cf65-blocks' ),
								LABELS[ element ]
							) }
							disabled={
								index < 0 || index >= visible.length - 1
							}
							accessibleWhenDisabled
							onClick={ () =>
								onChange( moveElement( value, element, 1 ) )
							}
						/>
					</Flex>
				);
			} ) }
		</fieldset>
	);
}

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panel.
 */
export default function LayoutPanel( { attributes, setAttributes } ) {
	const layout = attributes.layout ?? 'card';
	const props = { attributes, setAttributes };
	const text = ( attribute, label, help ) => (
		<TextControl
			__nextHasNoMarginBottom
			__next40pxDefaultSize
			label={ label }
			help={ help }
			value={ attributes[ attribute ] ?? '' }
			onChange={ ( next ) => setAttributes( { [ attribute ]: next } ) }
		/>
	);

	return (
		<PanelBody title={ __( 'Darstellung', 'cf65-blocks' ) }>
			<SelectControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ __( 'Layout', 'cf65-blocks' ) }
				help={
					layout === 'template'
						? __(
								'Die Blöcke im ersten Eintrag gelten für alle Beiträge. Werte über „Dynamischer Inhalt“ (Quelle: Aktueller Beitrag) zeigen den jeweiligen Beitrag.',
								'cf65-blocks'
							)
						: undefined
				}
				value={ layout }
				options={ LAYOUTS }
				onChange={ ( next ) => setAttributes( { layout: next } ) }
			/>
			{ layout !== 'template' && (
				<>
					<ElementsControl
						value={ attributes.elements }
						onChange={ ( next ) =>
							setAttributes( { elements: next } )
						}
					/>
					<TitleLevelControl
						value={ attributes.titleLevel }
						onChange={ ( next ) =>
							setAttributes( { titleLevel: next } )
						}
					/>
					<RangeControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __(
							'Länge des Auszugs (Wörter)',
							'cf65-blocks'
						) }
						min={ 5 }
						max={ 100 }
						value={ attributes.excerptLength ?? 20 }
						onChange={ ( next ) =>
							setAttributes( { excerptLength: next ?? 20 } )
						}
					/>
					<SelectControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __( 'Bildgrösse', 'cf65-blocks' ) }
						value={ attributes.imageSize ?? 'medium_large' }
						options={ IMAGE_SIZES }
						onChange={ ( next ) =>
							setAttributes( { imageSize: next } )
						}
					/>
					{ text(
						'buttonText',
						__( 'Button-Text', 'cf65-blocks' ),
						__(
							'Screenreader hören zusätzlich den Titel.',
							'cf65-blocks'
						)
					) }
				</>
			) }
			{ text(
				'noResults',
				__( 'Text ohne Beiträge', 'cf65-blocks' ),
				__( 'Leer: Block wird ausgeblendet.', 'cf65-blocks' )
			) }
			<ResponsiveSelect
				{ ...props }
				attribute="columns"
				label={ __( 'Spalten', 'cf65-blocks' ) }
				options={ COLUMN_OPTIONS }
			/>
			<ResponsiveLength
				{ ...props }
				attribute="gap"
				label={ __( 'Abstand', 'cf65-blocks' ) }
			/>
			<ResponsiveLength
				{ ...props }
				attribute="rowGap"
				label={ __( 'Abstand der Zeilen', 'cf65-blocks' ) }
			/>
		</PanelBody>
	);
}
