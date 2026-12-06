/**
 * Bedienelemente für Shape Divider, Blob-Masken und Verläufe.
 */
import { ColorPalette } from '@wordpress/block-editor';
import {
	Button,
	Flex,
	PanelBody,
	RangeControl,
	SelectControl,
	ToggleControl,
} from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

import ResponsiveLength from '../components/responsive-length';
import { ATTRIBUTE, MAX_LAYERS, sanitizeDividers } from './dividers';
import { DEFAULT_ANGLE, sanitizeGradient } from './icon-style';
import { BLOB_OPTIONS, DIVIDER_OPTIONS } from './shapes';

/**
 * Farbverlauf `{ from, to, angle }` ein-/ausschalten und bearbeiten.
 *
 * @param {Object}                           props
 * @param {string}                           props.label    Beschriftung.
 * @param {Object|undefined}                 props.value    Verlauf.
 * @param {(next: Object|undefined) => void} props.onChange Setter.
 * @return {Element} Control.
 */
export function GradientControl( { label, value, onChange } ) {
	const gradient = sanitizeGradient( value );
	// Angefangener Verlauf (eine Farbe fehlt) bleibt sichtbar.
	const [ draft, setDraft ] = useState( null );
	const current = gradient ?? draft;
	const update = ( patch ) => {
		const next = { ...( current ?? {} ), ...patch };
		if ( sanitizeGradient( next ) ) {
			setDraft( null );
			onChange( next );
		} else {
			setDraft( next );
			onChange( undefined );
		}
	};
	return (
		<fieldset className="cf65-gradient-control">
			<legend className="components-base-control__label">
				{ label }
			</legend>
			<ToggleControl
				__nextHasNoMarginBottom
				label={ __( 'Farbverlauf', 'cf65-blocks' ) }
				checked={ !! current }
				onChange={ ( checked ) => {
					setDraft( checked ? { angle: DEFAULT_ANGLE } : null );
					if ( ! checked ) {
						onChange( undefined );
					}
				} }
			/>
			{ current && (
				<>
					<p className="components-base-control__help">
						{ __( 'Startfarbe', 'cf65-blocks' ) }
					</p>
					<ColorPalette
						value={ current.from }
						onChange={ ( from ) => update( { from } ) }
					/>
					<p className="components-base-control__help">
						{ __( 'Endfarbe', 'cf65-blocks' ) }
					</p>
					<ColorPalette
						value={ current.to }
						onChange={ ( to ) => update( { to } ) }
					/>
					<RangeControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __( 'Winkel (Grad)', 'cf65-blocks' ) }
						value={ current.angle ?? DEFAULT_ANGLE }
						min={ 0 }
						max={ 360 }
						step={ 15 }
						onChange={ ( angle ) => update( { angle } ) }
					/>
				</>
			) }
		</fieldset>
	);
}

const POSITION_LABELS = {
	top: __( 'Oben', 'cf65-blocks' ),
	bottom: __( 'Unten', 'cf65-blocks' ),
};

/**
 * Eine Lage bearbeiten.
 *
 * @param {Object}                 props
 * @param {Object}                 props.layer    Lage.
 * @param {number}                 props.index    Nummer (ab 0).
 * @param {(next: Object) => void} props.onChange Setter.
 * @param {() => void}             props.onRemove Entfernen.
 * @return {Element} Control.
 */
function LayerControl( { layer, index, onChange, onRemove } ) {
	const set = ( key ) => ( next ) =>
		onChange( { ...layer, [ key ]: next === '' ? undefined : next } );
	return (
		<fieldset className="cf65-divider-layer">
			<legend className="components-base-control__label">
				{ sprintf(
					/* translators: %d: Nummer der Lage. */
					__( 'Lage %d', 'cf65-blocks' ),
					index + 1
				) }
			</legend>
			<SelectControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ __( 'Form', 'cf65-blocks' ) }
				value={ layer.shape ?? DIVIDER_OPTIONS[ 0 ].value }
				options={ DIVIDER_OPTIONS }
				onChange={ set( 'shape' ) }
			/>
			<fieldset>
				<legend className="components-base-control__label">
					{ __( 'Farbe', 'cf65-blocks' ) }
				</legend>
				<ColorPalette
					value={ layer.color }
					onChange={ set( 'color' ) }
				/>
			</fieldset>
			<RangeControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ __( 'Deckkraft', 'cf65-blocks' ) }
				value={ layer.opacity ?? 1 }
				min={ 0 }
				max={ 1 }
				step={ 0.05 }
				onChange={ set( 'opacity' ) }
			/>
			<ResponsiveLength
				label={ __( 'Höhe', 'cf65-blocks' ) }
				attribute="height"
				attributes={ layer }
				setAttributes={ ( next ) => onChange( { ...layer, ...next } ) }
			/>
			<ToggleControl
				__nextHasNoMarginBottom
				label={ __( 'Waagrecht spiegeln', 'cf65-blocks' ) }
				checked={ !! layer.flipX }
				onChange={ ( checked ) =>
					set( 'flipX' )( checked || undefined )
				}
			/>
			<ToggleControl
				__nextHasNoMarginBottom
				label={ __( 'Umkehren', 'cf65-blocks' ) }
				checked={ !! layer.invert }
				onChange={ ( checked ) =>
					set( 'invert' )( checked || undefined )
				}
			/>
			<Button variant="link" isDestructive onClick={ onRemove }>
				{ __( 'Lage entfernen', 'cf65-blocks' ) }
			</Button>
		</fieldset>
	);
}

/**
 * Panel „Formen am Rand“ (Shape Divider).
 *
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panel.
 */
export function DividersPanel( { attributes, setAttributes } ) {
	const dividers = sanitizeDividers( attributes[ ATTRIBUTE ] ) ?? {};
	const [ position, setPosition ] = useState( 'bottom' );
	const layers = dividers[ position ] ?? [];

	const save = ( nextLayers ) => {
		const next = { ...dividers, [ position ]: nextLayers };
		if ( ! nextLayers.length ) {
			delete next[ position ];
		}
		setAttributes( {
			[ ATTRIBUTE ]: Object.keys( next ).length ? next : undefined,
		} );
	};

	return (
		<PanelBody
			title={ __( 'Formen am Rand', 'cf65-blocks' ) }
			initialOpen={ false }
		>
			<div
				role="group"
				className="cf65-responsive-control__devices"
				aria-label={ __( 'Rand', 'cf65-blocks' ) }
			>
				{ Object.entries( POSITION_LABELS ).map( ( [ key, label ] ) => (
					<Button
						key={ key }
						size="small"
						variant={ position === key ? 'primary' : 'tertiary' }
						isPressed={ position === key }
						onClick={ () => setPosition( key ) }
					>
						{ label }
						{ dividers[ key ] ? ' •' : '' }
					</Button>
				) ) }
			</div>
			{ layers.map( ( layer, index ) => (
				<LayerControl
					key={ index }
					layer={ layer }
					index={ index }
					onChange={ ( next ) =>
						save(
							layers.map( ( item, i ) =>
								i === index ? next : item
							)
						)
					}
					onRemove={ () =>
						save( layers.filter( ( item, i ) => i !== index ) )
					}
				/>
			) ) }
			<Flex justify="flex-start">
				<Button
					variant="secondary"
					disabled={ layers.length >= MAX_LAYERS }
					onClick={ () =>
						save( [
							...layers,
							layers.length
								? {
										...layers[ layers.length - 1 ],
										opacity: 0.5,
									}
								: { height: { desktop: '80px' } },
						] )
					}
				>
					{ __( 'Lage hinzufügen', 'cf65-blocks' ) }
				</Button>
			</Flex>
			<p className="components-base-control__help">
				{ __(
					'Bis zu drei Lagen pro Rand; spätere Lagen liegen vorne. Ohne Farbe weiss.',
					'cf65-blocks'
				) }
			</p>
		</PanelBody>
	);
}

/**
 * Panel „Bildform“ (Blob-Maske).
 *
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panel.
 */
export function BlobPanel( { attributes, setAttributes } ) {
	return (
		<PanelBody
			title={ __( 'Bildform', 'cf65-blocks' ) }
			initialOpen={ false }
		>
			<SelectControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ __( 'Form', 'cf65-blocks' ) }
				value={ attributes.styleBlob ?? '' }
				options={ [
					{
						value: '',
						label: __( 'Keine (rechteckig)', 'cf65-blocks' ),
					},
					...BLOB_OPTIONS,
				] }
				onChange={ ( next ) =>
					setAttributes( { styleBlob: next || undefined } )
				}
				help={ __(
					'Schneidet das Bild in eine organische Form. Wirkt am besten bei quadratischen Bildern.',
					'cf65-blocks'
				) }
			/>
		</PanelBody>
	);
}
