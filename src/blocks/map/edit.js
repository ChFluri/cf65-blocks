/**
 * Editor: Platzhalter wie auf der Website (keine Karte, keine Verbindung
 * zu OpenStreetMap beim Bearbeiten). Koordinaten entstehen per Suche nach
 * der Adresse (Nominatim, nur auf Klick) oder per Eingabe.
 */
import { InspectorControls, useBlockProps } from '@wordpress/block-editor';
import {
	Button,
	Notice,
	PanelBody,
	Placeholder,
	RangeControl,
	TextControl,
	TextareaControl,
	ToggleControl,
} from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

import ColorPanel from '../../components/color-panel';
import { FilterControl } from '../../components/effect-controls';
import InspectorTabs from '../../components/inspector-tabs';
import LengthControl from '../../components/length-control';
import ResponsiveLength from '../../components/responsive-length';
import { PartTypographyPanel } from '../../components/text-style-panels';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';
import {
	formatCoordinate,
	osmUrl,
	parseCoordinates,
	validZoom,
} from './coordinates';
import {
	ADDRESS_CLASS,
	DEFAULT_LINK_TEXT,
	LINK_CLASS,
	PLACEHOLDER_CLASS,
} from './save';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;
const NOMINATIM = 'https://nominatim.openstreetmap.org/search';

/**
 * Adresse über Nominatim (OpenStreetMap) in Koordinaten umwandeln.
 *
 * @param {string} query Adresse.
 * @return {Promise<{lat: number, lng: number}|null>} Treffer oder null.
 */
async function geocode( query ) {
	const url = `${ NOMINATIM }?format=jsonv2&limit=1&q=${ encodeURIComponent(
		query
	) }`;
	const response = await window.fetch( url, {
		headers: { Accept: 'application/json' },
	} );
	if ( ! response.ok ) {
		throw new Error( String( response.status ) );
	}
	const [ hit ] = await response.json();
	return hit
		? ( parseCoordinates( `${ hit.lat }, ${ hit.lon }` ) ?? null )
		: null;
}

/**
 * Eigener Linktext; der Standardwert aus block.json zählt nicht als eigener.
 *
 * @param {unknown} value Attribut `linkText`.
 * @return {string} Eigener Text oder ''.
 */
const customLinkText = ( value ) => {
	const text = typeof value === 'string' ? value.trim() : '';
	return text === DEFAULT_LINK_TEXT ? '' : text;
};

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { uniqueId, address } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const [ status, setStatus ] = useState( null );
	const [ coordinates, setCoordinates ] = useState( '' );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const blockProps = useBlockProps( {
		className: blockClassName( 'map', uniqueId ),
	} );
	const href = osmUrl( attributes );
	const props = { attributes, setAttributes };

	const search = async () => {
		const query = ( address ?? '' ).trim();
		if ( ! query ) {
			return;
		}
		setStatus( { type: 'busy' } );
		try {
			const hit = await geocode( query );
			if ( hit ) {
				setAttributes( hit );
				setStatus( null );
			} else {
				setStatus( {
					type: 'warning',
					text: __(
						'Keine Koordinaten zu dieser Adresse gefunden.',
						'cf65-blocks'
					),
				} );
			}
		} catch {
			setStatus( {
				type: 'error',
				text: __(
					'Die Suche bei OpenStreetMap hat nicht geklappt. Koordinaten von Hand eingeben?',
					'cf65-blocks'
				),
			} );
		}
	};

	const applyCoordinates = ( text ) => {
		setCoordinates( text );
		const parsed = parseCoordinates( text );
		if ( parsed ) {
			setAttributes( parsed );
		}
	};

	const color = ( attr, label, hover = false ) => ( {
		label,
		value: attributes[ attr ],
		onChange: ( next ) => setAttributes( { [ attr ]: next } ),
		hover: hover
			? {
					value: attributes[ `${ attr }Hover` ],
					onChange: ( next ) =>
						setAttributes( { [ `${ attr }Hover` ]: next } ),
				}
			: undefined,
	} );

	const position = href
		? `${ formatCoordinate( attributes.lat ) }, ${ formatCoordinate(
				attributes.lng
			) }`
		: '';

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<>
							<PanelBody
								title={ __( 'Standort', 'cf65-blocks' ) }
							>
								<TextareaControl
									__nextHasNoMarginBottom
									label={ __( 'Adresse', 'cf65-blocks' ) }
									help={ __(
										'Erscheint über dem Link und als Text der Markierung.',
										'cf65-blocks'
									) }
									rows={ 3 }
									value={ address ?? '' }
									onChange={ ( next ) =>
										setAttributes( { address: next } )
									}
								/>
								<Button
									variant="secondary"
									isBusy={ status?.type === 'busy' }
									disabled={
										! ( address ?? '' ).trim() ||
										status?.type === 'busy'
									}
									onClick={ search }
								>
									{ __(
										'Koordinaten suchen',
										'cf65-blocks'
									) }
								</Button>
								<p className="components-base-control__help">
									{ __(
										'Die Suche schickt die Adresse an OpenStreetMap (Nominatim).',
										'cf65-blocks'
									) }
								</p>
								{ status?.text && (
									<Notice
										status={ status.type }
										isDismissible={ false }
									>
										{ status.text }
									</Notice>
								) }
								<TextControl
									__nextHasNoMarginBottom
									__next40pxDefaultSize
									label={ __(
										'Koordinaten (Breite, Länge)',
										'cf65-blocks'
									) }
									help={
										position
											? sprintf(
													/* translators: %s: Koordinaten. */
													__(
														'Aktuell: %s',
														'cf65-blocks'
													),
													position
												)
											: __(
													'z. B. 47.3769, 8.5417',
													'cf65-blocks'
												)
									}
									value={ coordinates }
									onChange={ applyCoordinates }
								/>
								<RangeControl
									__nextHasNoMarginBottom
									__next40pxDefaultSize
									label={ __( 'Zoom', 'cf65-blocks' ) }
									help={ __(
										'1 = Welt, 15 = Quartier, 19 = Gebäude',
										'cf65-blocks'
									) }
									min={ 1 }
									max={ 19 }
									value={ validZoom( attributes.zoom ) }
									onChange={ ( next ) =>
										setAttributes( {
											zoom: validZoom( next ),
										} )
									}
								/>
							</PanelBody>
							<PanelBody title={ __( 'Karte', 'cf65-blocks' ) }>
								<ResponsiveLength
									{ ...props }
									attribute="height"
									label={ __( 'Höhe', 'cf65-blocks' ) }
								/>
								<ToggleControl
									__nextHasNoMarginBottom
									label={ __(
										'Zoomen mit dem Mausrad',
										'cf65-blocks'
									) }
									help={ __(
										'Aus: Die Seite scrollt normal weiter; gezoomt wird mit + / −.',
										'cf65-blocks'
									) }
									checked={ !! attributes.scrollZoom }
									onChange={ ( next ) =>
										setAttributes( { scrollZoom: next } )
									}
								/>
								<TextControl
									__nextHasNoMarginBottom
									__next40pxDefaultSize
									label={ __( 'Linktext', 'cf65-blocks' ) }
									value={ customLinkText(
										attributes.linkText
									) }
									placeholder={ __(
										'Auf OpenStreetMap öffnen',
										'cf65-blocks'
									) }
									onChange={ ( next ) =>
										setAttributes( { linkText: next } )
									}
								/>
							</PanelBody>
						</>
					}
					style={
						<>
							<PartTypographyPanel
								{ ...props }
								title={ __( 'Adresse', 'cf65-blocks' ) }
								part="address"
							/>
							<PartTypographyPanel
								{ ...props }
								title={ __( 'Knopf', 'cf65-blocks' ) }
								part="button"
							/>
							<PanelBody
								title={ __(
									'Aussehen der Karte',
									'cf65-blocks'
								) }
								initialOpen={ false }
							>
								<LengthControl
									label={ __(
										'Eckenradius des Knopfs',
										'cf65-blocks'
									) }
									value={ attributes.buttonRadius }
									onChange={ ( next ) =>
										setAttributes( { buttonRadius: next } )
									}
								/>
								<FilterControl
									{ ...props }
									attribute="mapFilter"
									label={ __(
										'Filter der Karte',
										'cf65-blocks'
									) }
								/>
								<p className="components-base-control__help">
									{ __(
										'Wirkt auf der Website, sobald die Karte geladen ist.',
										'cf65-blocks'
									) }
								</p>
							</PanelBody>
							<ColorPanel
								title={ __( 'Farben', 'cf65-blocks' ) }
								colorSettings={ [
									color(
										'placeholderBackground',
										__( 'Hintergrund', 'cf65-blocks' )
									),
									color(
										'textColor',
										__( 'Text', 'cf65-blocks' )
									),
									color(
										'linkColor',
										__( 'Link', 'cf65-blocks' )
									),
									color(
										'buttonColor',
										__( 'Knopf, Text', 'cf65-blocks' ),
										true
									),
									color(
										'buttonBackground',
										__(
											'Knopf, Hintergrund',
											'cf65-blocks'
										),
										true
									),
									color(
										'buttonBorderColor',
										__( 'Knopf, Rahmen', 'cf65-blocks' ),
										true
									),
								] }
							/>
						</>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<div { ...blockProps }>
				{ href ? (
					<div className={ PLACEHOLDER_CLASS }>
						{ address?.trim() && (
							<p className={ ADDRESS_CLASS }>
								{ address.trim() }
							</p>
						) }
						<span className="cf65-map__load">
							{ __( 'Karte laden', 'cf65-blocks' ) }
						</span>
						<span className={ LINK_CLASS }>
							{ customLinkText( attributes.linkText ) ||
								// Gespeichert wird der deutsche Standardtext;
								// MapRenderer übersetzt ihn bei der Ausgabe.
								__(
									'Auf OpenStreetMap öffnen',
									'cf65-blocks'
								) }
						</span>
					</div>
				) : (
					<Placeholder
						icon="location-alt"
						label={ __( 'Karte', 'cf65-blocks' ) }
						instructions={ __(
							'Adresse in der Seitenleiste eingeben und „Koordinaten suchen“ klicken, oder Koordinaten einfügen.',
							'cf65-blocks'
						) }
					/>
				) }
			</div>
		</>
	);
}
