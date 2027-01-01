/**
 * Bedienelemente für den Hintergrund eines Blocks: Farbe, Verlauf, Bild
 * (Werte: includes/Styles/panels.json).
 */
import { MediaUpload, MediaUploadCheck } from '@wordpress/block-editor';
import {
	Button,
	Flex,
	FlexItem,
	PanelBody,
	SelectControl,
	ToggleControl,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import { LARGER, withDeviceValue } from '../../components/cascade';
import ChoiceControl from '../../components/choice-control';
import ColorPanel, { ColorField } from '../../components/color-panel';
import { ControlHeader } from '../../components/control-header';
import DeviceSwitch, { useDevice } from '../../components/device-switch';
import { BLENDS, FocalPoint } from '../../components/image-panels';
import NumberSlider from '../../components/number-slider';
import ResponsiveLength from '../../components/responsive-length';
import { withBinding } from '../../dynamic/binding';
import DynamicControl from '../../dynamic/dynamic-control';
import {
	IMAGE_SCHEMES,
	sanitizeImage,
	sanitizeUrl,
} from '../../security/sanitize';
import { PANELS } from './definitions';

/**
 * Optionen für ein Enum-Attribut aus panels.json mit Beschriftungen.
 *
 * @param {string}   panel  Panel.
 * @param {string}   attr   Attribut.
 * @param {string[]} labels Beschriftungen in der Reihenfolge der Werte.
 * @return {Array<{label: string, value: string}>} Optionen inkl. „Standard“.
 */
function enumOptions( panel, attr, labels ) {
	const entry = PANELS[ panel ].styles.find( ( item ) => item.attr === attr );
	return [
		{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
		...entry.values.map( ( value, index ) => ( {
			label: labels[ index ] ?? value,
			value,
		} ) ),
	];
}

/**
 * @param {Object}                           props
 * @param {string}                           props.label    Beschriftung.
 * @param {string}                           props.value    Wert.
 * @param {Array}                            props.options  Optionen.
 * @param {(next: string|undefined) => void} props.onChange Setter (leer → undefined).
 * @return {Element} Auswahl.
 */
function Select( { label, value, options, onChange } ) {
	return (
		<SelectControl
			__nextHasNoMarginBottom
			__next40pxDefaultSize
			label={ label }
			value={ value ?? '' }
			options={ options }
			onChange={ ( next ) => onChange( next === '' ? undefined : next ) }
		/>
	);
}

/**
 * Zweite Farbe und Winkel des Hintergrundverlaufs.
 *
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Bedienelemente.
 */
function GradientControls( { attributes, setAttributes } ) {
	const { styleBackgroundColor2, styleBackgroundAngle } = attributes;
	return (
		<>
			<ColorField
				label={ __( 'Zweite Farbe (Verlauf)', 'cf65-blocks' ) }
				value={ styleBackgroundColor2 }
				onChange={ ( next ) =>
					setAttributes( { styleBackgroundColor2: next } )
				}
			/>
			{ styleBackgroundColor2 && (
				<NumberSlider
					label={ __( 'Winkel (Grad)', 'cf65-blocks' ) }
					value={ styleBackgroundAngle?.replace( 'deg', '' ) }
					onChange={ ( next ) =>
						setAttributes( {
							styleBackgroundAngle: next && `${ next }deg`,
						} )
					}
					fallback={ 180 }
					min={ 0 }
					max={ 360 }
					step={ 15 }
				/>
			) }
		</>
	);
}

/**
 * Bild aus der Mediathek, pro Gerät ein eigenes. Das Bild für Desktop steht
 * in `styleBackgroundImage`, die anderen in `styleBackgroundImages`.
 *
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Bedienelement.
 */
function ImagePicker( { attributes, setAttributes } ) {
	const device = useDevice();
	const label = __( 'Bild', 'cf65-blocks' );
	const images = {
		...attributes.styleBackgroundImages,
		desktop: attributes.styleBackgroundImage,
	};
	const own = ( name ) => sanitizeImage( images[ name ] );
	const image = own( device );
	const shown = [ device, ...LARGER[ device ] ].map( own ).find( Boolean );
	const preview = sanitizeUrl( shown?.url, IMAGE_SCHEMES );
	const set = ( media ) => {
		const next =
			sanitizeImage( { url: media?.url, id: media?.id } ) ?? undefined;
		setAttributes(
			device === 'desktop'
				? { styleBackgroundImage: next }
				: {
						styleBackgroundImages: withDeviceValue(
							attributes.styleBackgroundImages,
							device,
							next
						),
					}
		);
	};
	return (
		<div role="group" aria-label={ label } className="cf65-control">
			<ControlHeader label={ label }>
				<DeviceSwitch
					device={ device }
					has={ ( name ) => !! own( name ) }
				/>
			</ControlHeader>
			{ preview && (
				<img
					className="cf65-panel-background__preview"
					src={ preview }
					alt=""
				/>
			) }
			<MediaUploadCheck>
				<Flex justify="flex-start" gap={ 2 }>
					<FlexItem>
						<MediaUpload
							allowedTypes={ [ 'image' ] }
							value={ image?.id }
							onSelect={ set }
							render={ ( { open } ) => (
								<Button
									variant="secondary"
									size="small"
									onClick={ open }
								>
									{ image
										? __( 'Bild ersetzen', 'cf65-blocks' )
										: __( 'Bild wählen', 'cf65-blocks' ) }
								</Button>
							) }
						/>
					</FlexItem>
					{ image && (
						<FlexItem>
							<Button
								variant="tertiary"
								size="small"
								isDestructive
								onClick={ () => set( undefined ) }
							>
								{ __( 'Entfernen', 'cf65-blocks' ) }
							</Button>
						</FlexItem>
					) }
				</Flex>
			</MediaUploadCheck>
		</div>
	);
}

/** Lage aus der Auswahl (`styleBackgroundPosition`) als Fokuspunkt. */
const FOCUS = {
	'top center': [ '50%', '0%' ],
	'bottom center': [ '50%', '100%' ],
	'center left': [ '0%', '50%' ],
	'center right': [ '100%', '50%' ],
};

/**
 * Lage des Bildes: Fokuspunkt pro Gerät, ohne festes Bild eine Auswahl. Der
 * Fokuspunkt ersetzt eine früher gewählte Position.
 *
 * @param {Object}                  props
 * @param {string|null}             props.src           Angezeigtes Bild.
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Bedienelement.
 */
function PositionControl( { src, attributes, setAttributes } ) {
	const { styleBackgroundPosition: position } = attributes;
	if ( ! src ) {
		return (
			<Select
				label={ __( 'Position', 'cf65-blocks' ) }
				value={ position }
				options={ enumOptions(
					'backgroundImage',
					'styleBackgroundPosition',
					[
						__( 'Mitte', 'cf65-blocks' ),
						__( 'Oben', 'cf65-blocks' ),
						__( 'Unten', 'cf65-blocks' ),
						__( 'Links', 'cf65-blocks' ),
						__( 'Rechts', 'cf65-blocks' ),
					]
				) }
				onChange={ ( next ) =>
					setAttributes( { styleBackgroundPosition: next } )
				}
			/>
		);
	}
	const [ x, y ] = FOCUS[ position ] ?? [];
	const values = ( own, initial ) =>
		initial ? { desktop: initial, ...own } : own;
	return (
		<FocalPoint
			src={ src }
			x="styleBackgroundFocusX"
			y="styleBackgroundFocusY"
			attributes={ {
				styleBackgroundFocusX: values(
					attributes.styleBackgroundFocusX,
					x
				),
				styleBackgroundFocusY: values(
					attributes.styleBackgroundFocusY,
					y
				),
			} }
			setAttributes={ ( next ) =>
				setAttributes( {
					...next,
					...( x && { styleBackgroundPosition: 'center center' } ),
				} )
			}
		/>
	);
}

/** Auf Tablet und Handy scrollt das Bild mit (iOS kann es nicht fixieren). */
const FIXED = { desktop: 'fixed', tablet: 'scroll' };

/**
 * Hintergrundfarbe und/oder Hintergrundbild (statisch oder dynamisch).
 *
 * @param {Object}                  props
 * @param {string[]}                props.panels        Aktive Panels.
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @param {Object}                  [props.context]     Block-Kontext.
 * @return {Element} Panels.
 */
export function BackgroundPanel( {
	panels,
	attributes,
	setAttributes,
	context,
} ) {
	const props = { attributes, setAttributes };
	const color = panels.includes( 'backgroundColor' );
	const gradient = panels.includes( 'backgroundGradient' );
	const src = sanitizeUrl(
		sanitizeImage( attributes.styleBackgroundImage )?.url,
		IMAGE_SCHEMES
	);

	return (
		<>
			{ ( color || gradient ) && (
				<ColorPanel
					title={
						color
							? __( 'Hintergrundfarbe', 'cf65-blocks' )
							: __( 'Hintergrundverlauf', 'cf65-blocks' )
					}
					initialOpen={ false }
					colorSettings={
						color
							? [
									{
										label: __(
											'Hintergrund',
											'cf65-blocks'
										),
										value: attributes.styleBackgroundColor,
										onChange: ( next ) =>
											setAttributes( {
												styleBackgroundColor: next,
											} ),
										hover: {
											value: attributes.styleBackgroundColorHover,
											onChange: ( next ) =>
												setAttributes( {
													styleBackgroundColorHover:
														next,
												} ),
										},
									},
								]
							: []
					}
				>
					{ gradient && <GradientControls { ...props } /> }
				</ColorPanel>
			) }
			{ panels.includes( 'backgroundImage' ) && (
				<PanelBody
					title={ __( 'Hintergrundbild', 'cf65-blocks' ) }
					initialOpen={ false }
				>
					<ImagePicker { ...props } />
					<DynamicControl
						kind="image"
						binding={ attributes.dynamic?.styleBackgroundImage }
						postType={ context?.postType }
						help={ __(
							'Optional: Bild aus dem aktuellen Beitrag. Das gewählte Bild oben dient als Fallback.',
							'cf65-blocks'
						) }
						onChange={ ( next ) =>
							setAttributes( {
								dynamic: withBinding(
									attributes.dynamic,
									'styleBackgroundImage',
									next
								),
							} )
						}
					/>
					<PositionControl { ...props } src={ src } />
					<Select
						label={ __( 'Grösse', 'cf65-blocks' ) }
						value={ attributes.styleBackgroundSize }
						options={ enumOptions(
							'backgroundImage',
							'styleBackgroundSize',
							[
								__( 'Füllen', 'cf65-blocks' ),
								__( 'Einpassen', 'cf65-blocks' ),
								__( 'Originalgrösse', 'cf65-blocks' ),
							]
						) }
						onChange={ ( next ) =>
							setAttributes( { styleBackgroundSize: next } )
						}
					/>
					<ResponsiveLength
						{ ...props }
						attribute="styleBackgroundWidth"
						label={ __( 'Eigene Bildbreite', 'cf65-blocks' ) }
					/>
					<Select
						label={ __( 'Wiederholen', 'cf65-blocks' ) }
						value={ attributes.styleBackgroundRepeat }
						options={ enumOptions(
							'backgroundImage',
							'styleBackgroundRepeat',
							[
								__( 'Nicht wiederholen', 'cf65-blocks' ),
								__( 'Wiederholen', 'cf65-blocks' ),
								__( 'Horizontal', 'cf65-blocks' ),
								__( 'Vertikal', 'cf65-blocks' ),
							]
						) }
						onChange={ ( next ) =>
							setAttributes( { styleBackgroundRepeat: next } )
						}
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'Beim Scrollen stehen bleiben',
							'cf65-blocks'
						) }
						help={ __(
							'Nur auf dem Desktop; auf Tablet und Handy scrollt das Bild mit.',
							'cf65-blocks'
						) }
						checked={
							attributes.styleBackgroundAttachment?.desktop ===
							'fixed'
						}
						onChange={ ( checked ) =>
							setAttributes( {
								styleBackgroundAttachment: checked
									? FIXED
									: undefined,
							} )
						}
					/>
					<ChoiceControl
						label={ __(
							'Mischmodus mit der Hintergrundfarbe',
							'cf65-blocks'
						) }
						value={ attributes.styleBackgroundBlend }
						options={ BLENDS }
						onChange={ ( next ) =>
							setAttributes( { styleBackgroundBlend: next } )
						}
					/>
				</PanelBody>
			) }
		</>
	);
}
