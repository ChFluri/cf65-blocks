/**
 * Zweite Farbe und Winkel eines Verlaufs.
 */
import { __ } from '@wordpress/i18n';

import { ColorField } from './color-panel';
import NumberSlider from './number-slider';

/**
 * @param {Object}                  props
 * @param {string}                  props.label          Beschriftung der zweiten Farbe.
 * @param {string}                  props.colorAttribute Attribut der Farbe (bei Hover mit Endung `Hover`).
 * @param {string}                  props.angleAttribute Attribut des Winkels.
 * @param {Object}                  props.attributes     Attribute.
 * @param {(attrs: Object) => void} props.setAttributes  Setter.
 * @return {Element} Bedienelemente.
 */
export default function GradientFields( {
	label,
	colorAttribute,
	angleAttribute,
	attributes,
	setAttributes,
} ) {
	const hoverAttribute = `${ colorAttribute }Hover`;
	const set = ( attribute ) => ( next ) =>
		setAttributes( { [ attribute ]: next } );
	return (
		<>
			<ColorField
				label={ label }
				value={ attributes[ colorAttribute ] }
				onChange={ set( colorAttribute ) }
				hover={ {
					value: attributes[ hoverAttribute ],
					onChange: set( hoverAttribute ),
				} }
			/>
			{ ( attributes[ colorAttribute ] ||
				attributes[ hoverAttribute ] ) && (
				<NumberSlider
					label={ __( 'Winkel (Grad)', 'cf65-blocks' ) }
					value={ attributes[ angleAttribute ]?.replace( 'deg', '' ) }
					onChange={ ( next ) =>
						set( angleAttribute )( next && `${ next }deg` )
					}
					fallback={ 90 }
					min={ 0 }
					max={ 360 }
					step={ 15 }
				/>
			) }
		</>
	);
}
