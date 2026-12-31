/**
 * Regler mit Zahlenfeld für Zahlen ohne Einheit (gespeichert als String).
 */
import { RangeControl } from '@wordpress/components';

import { ControlHeader, ResetButton } from './control-header';

/**
 * @param {Object}                           props
 * @param {string}                           props.label    Beschriftung.
 * @param {string|undefined}                 props.value    Wert.
 * @param {(next: string|undefined) => void} props.onChange Setter.
 * @param {number}                           props.fallback Wert, der ohne Angabe gilt.
 * @param {number}                           props.min      Kleinster Wert.
 * @param {number}                           props.max      Grösster Wert.
 * @param {number}                           props.step     Schritt.
 * @param {Element}                          [props.tools]  Umschalter neben der Beschriftung.
 * @return {Element} Control.
 */
export default function NumberSlider( {
	label,
	value,
	onChange,
	fallback,
	min,
	max,
	step,
	tools,
} ) {
	const isSet = value !== undefined && value !== '';
	return (
		<div className="cf65-control">
			<ControlHeader label={ label }>
				{ tools }
				{ isSet && (
					<span className="cf65-control__end">
						<ResetButton onClick={ () => onChange( undefined ) } />
					</span>
				) }
			</ControlHeader>
			<RangeControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ label }
				hideLabelFromVision
				value={ isSet ? Number( value ) : undefined }
				initialPosition={ fallback }
				placeholder={ String( fallback ) }
				min={ min }
				max={ max }
				step={ step }
				onChange={ ( next ) =>
					onChange( next === undefined ? undefined : String( next ) )
				}
			/>
		</div>
	);
}
