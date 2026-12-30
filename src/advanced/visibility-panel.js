/**
 * Panel „Sichtbarkeit“ (Tab „Erweitert“): Deckkraft, Ausblenden pro Gerät.
 */
import {
	CheckboxControl,
	PanelBody,
	RangeControl,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import { DEVICES } from './motion';
import { DEVICE_LABELS, parseNumber } from './panels';
import { ATTRIBUTE, sanitizeHide } from './visibility';

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panel.
 */
export function VisibilityPanel( { attributes, setAttributes } ) {
	const hidden = sanitizeHide( attributes[ ATTRIBUTE ] ) ?? [];
	const toggle = ( device ) => ( checked ) =>
		setAttributes( {
			[ ATTRIBUTE ]:
				sanitizeHide(
					checked
						? [ ...hidden, device ]
						: hidden.filter( ( item ) => item !== device )
				) ?? undefined,
		} );
	return (
		<PanelBody
			title={ __( 'Sichtbarkeit', 'cf65-blocks' ) }
			initialOpen={ false }
		>
			<RangeControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ __( 'Deckkraft', 'cf65-blocks' ) }
				value={ parseNumber( attributes.styleOpacity ) }
				initialPosition={ 1 }
				min={ 0 }
				max={ 1 }
				step={ 0.05 }
				allowReset
				onChange={ ( next ) =>
					setAttributes( {
						styleOpacity:
							typeof next === 'number'
								? String( next )
								: undefined,
					} )
				}
			/>
			<fieldset className="cf65-motion-devices">
				<legend className="components-base-control__label">
					{ __( 'Ausblenden auf', 'cf65-blocks' ) }
				</legend>
				{ DEVICES.map( ( device ) => (
					<CheckboxControl
						__nextHasNoMarginBottom
						key={ device }
						label={ DEVICE_LABELS[ device ] }
						checked={ hidden.includes( device ) }
						onChange={ toggle( device ) }
					/>
				) ) }
			</fieldset>
			<p className="components-base-control__help">
				{ __(
					'Im Editor bleibt der Block sichtbar. Der Inhalt steht weiterhin im HTML der Seite.',
					'cf65-blocks'
				) }
			</p>
		</PanelBody>
	);
}
