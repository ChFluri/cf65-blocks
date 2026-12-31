/**
 * Drehung und Deckkraft eines Icons, normal und bei Hover.
 */
import { __ } from '@wordpress/i18n';

import HoverField from './hover-field';
import NumberSlider from './number-slider';

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Bedienelemente.
 */
export default function IconEffects( props ) {
	return (
		<>
			<HoverField { ...props } attribute="iconRotate">
				{ ( { value, onChange, inherited, tools } ) => (
					<NumberSlider
						label={ __( 'Drehung (Grad)', 'cf65-blocks' ) }
						value={ value?.replace( 'deg', '' ) }
						onChange={ ( next ) =>
							onChange( next && `${ next }deg` )
						}
						fallback={ parseFloat( inherited ) || 0 }
						min={ -360 }
						max={ 360 }
						step={ 15 }
						tools={ tools }
					/>
				) }
			</HoverField>
			<HoverField { ...props } attribute="iconOpacity">
				{ ( { value, onChange, inherited, tools } ) => (
					<NumberSlider
						label={ __( 'Deckkraft des Icons', 'cf65-blocks' ) }
						value={ value }
						onChange={ onChange }
						fallback={ Number( inherited ?? 1 ) }
						min={ 0 }
						max={ 1 }
						step={ 0.05 }
						tools={ tools }
					/>
				) }
			</HoverField>
		</>
	);
}
