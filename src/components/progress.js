/**
 * Gemeinsames für Fortschrittsbalken und -kreis.
 */
import { RangeControl, ToggleControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

/**
 * @param {unknown} value Attribut `value`.
 * @return {number} Ganze Zahl 0–100.
 */
export function clampProgress( value ) {
	const number = Math.round( Number( value ) );
	return Number.isFinite( number )
		? Math.min( 100, Math.max( 0, number ) )
		: 0;
}

/**
 * Angezeigter Wert, z. B. „75 %“ (Umbruch verhindert das CSS).
 *
 * @param {unknown} value Attribut `value`.
 * @return {string} Text.
 */
export function progressText( value ) {
	return `${ clampProgress( value ) } %`;
}

/**
 * Einstellungen Wert, Anzeige und Animation.
 *
 * @param {Object}                 props
 * @param {Object}                 props.attributes    Attribute.
 * @param {(next: Object) => void} props.setAttributes Setter.
 */
export function ProgressControls( { attributes, setAttributes } ) {
	return (
		<>
			<RangeControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ __( 'Wert (%)', 'cf65-blocks' ) }
				min={ 0 }
				max={ 100 }
				value={ clampProgress( attributes.value ) }
				onChange={ ( next ) =>
					setAttributes( { value: clampProgress( next ) } )
				}
			/>
			<ToggleControl
				__nextHasNoMarginBottom
				label={ __( 'Prozentzahl anzeigen', 'cf65-blocks' ) }
				help={ __(
					'Ausgeblendet bleibt sie für Screenreader lesbar.',
					'cf65-blocks'
				) }
				checked={ !! attributes.showValue }
				onChange={ ( next ) => setAttributes( { showValue: next } ) }
			/>
			<ToggleControl
				__nextHasNoMarginBottom
				label={ __( 'Beim Sichtbarwerden füllen', 'cf65-blocks' ) }
				help={ __(
					'Nur auf der Website, nicht bei „Bewegung reduzieren“.',
					'cf65-blocks'
				) }
				checked={ !! attributes.animate }
				onChange={ ( next ) => setAttributes( { animate: next } ) }
			/>
		</>
	);
}
