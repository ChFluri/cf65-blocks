/**
 * Panel „Rahmen-Animation“ (Tab „Style“).
 */
import { PanelColorSettings } from '@wordpress/block-editor';
import {
	PanelBody,
	RangeControl,
	SelectControl,
	ToggleControl,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import {
	ATTRIBUTE,
	NUMBERS,
	sanitizeBorderAnimation,
} from './border-animation';

const TYPE_OPTIONS = [
	{ value: '', label: __( 'Keine', 'cf65-blocks' ) },
	{ value: 'light', label: __( 'Umlaufendes Licht', 'cf65-blocks' ) },
	{ value: 'double', label: __( 'Zwei Lichter', 'cf65-blocks' ) },
	{ value: 'gradient', label: __( 'Drehender Verlauf', 'cf65-blocks' ) },
];

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panel.
 */
export function BorderAnimationPanel( { attributes, setAttributes } ) {
	const animation = sanitizeBorderAnimation( attributes[ ATTRIBUTE ] ) ?? {};
	const { type } = animation;

	const set = ( key ) => ( next ) => {
		const value = { ...animation, [ key ]: next };
		if ( next === undefined || next === '' || next === false ) {
			delete value[ key ];
		}
		setAttributes( { [ ATTRIBUTE ]: value.type ? value : undefined } );
	};
	const range = ( key, scale = 1 ) => ( {
		__nextHasNoMarginBottom: true,
		__next40pxDefaultSize: true,
		value: ( animation[ key ] ?? NUMBERS[ key ].initial ) / scale,
		min: NUMBERS[ key ].min / scale,
		max: NUMBERS[ key ].max / scale,
		onChange: ( next ) =>
			set( key )(
				next === undefined ? undefined : Math.round( next * scale )
			),
	} );

	return (
		<>
			<PanelBody
				title={ __( 'Rahmen-Animation', 'cf65-blocks' ) }
				initialOpen={ false }
			>
				<SelectControl
					__nextHasNoMarginBottom
					__next40pxDefaultSize
					label={ __( 'Animation', 'cf65-blocks' ) }
					value={ type ?? '' }
					options={ TYPE_OPTIONS }
					onChange={ set( 'type' ) }
					help={
						type
							? __(
									'Folgt Breite und Eckenradius aus „Rahmen“. Wer im System „Bewegung reduzieren“ eingestellt hat, sieht das Licht ohne Bewegung.',
									'cf65-blocks'
								)
							: undefined
					}
				/>
				{ type && (
					<>
						<RangeControl
							{ ...range( 'width' ) }
							label={ __( 'Lichtbreite (px)', 'cf65-blocks' ) }
						/>
						{ type !== 'gradient' && (
							<RangeControl
								{ ...range( 'length' ) }
								label={ __(
									'Lichtlänge (Anteil in %)',
									'cf65-blocks'
								) }
							/>
						) }
						<RangeControl
							{ ...range( 'duration', 1000 ) }
							step={ 0.5 }
							label={ __( 'Umlaufzeit (s)', 'cf65-blocks' ) }
						/>
						<RangeControl
							{ ...range( 'glow' ) }
							label={ __( 'Leuchten (px)', 'cf65-blocks' ) }
						/>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __(
								'Gegen den Uhrzeigersinn',
								'cf65-blocks'
							) }
							checked={ !! animation.reverse }
							onChange={ set( 'reverse' ) }
						/>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __( 'Nur bei Hover', 'cf65-blocks' ) }
							checked={ !! animation.hover }
							onChange={ set( 'hover' ) }
						/>
					</>
				) }
			</PanelBody>
			{ type && (
				<PanelColorSettings
					title={ __( 'Farben der Rahmen-Animation', 'cf65-blocks' ) }
					initialOpen={ false }
					colorSettings={ [
						{
							label: __( 'Licht', 'cf65-blocks' ),
							value: animation.color,
							onChange: set( 'color' ),
						},
						{
							label: __( 'Zweite Farbe', 'cf65-blocks' ),
							value: animation.color2,
							onChange: set( 'color2' ),
						},
					] }
				/>
			) }
		</>
	);
}
