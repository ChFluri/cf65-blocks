/**
 * Panel „Hover“ (Tab „Erweitert“): Auslöser der Hover-Werte und Deckkraft.
 */
import { PanelBody, RangeControl, ToggleControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import { parseNumber } from './panels';

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panel.
 */
export function HoverPanel( { attributes, setAttributes } ) {
	return (
		<PanelBody title={ __( 'Hover', 'cf65-blocks' ) } initialOpen={ false }>
			<ToggleControl
				__nextHasNoMarginBottom
				label={ __( 'Auf die umgebende Box reagieren', 'cf65-blocks' ) }
				help={ __(
					'Alle Hover-Werte dieses Blocks gelten, sobald die Maus auf der umgebenden Spalte, Karte oder Box ist.',
					'cf65-blocks'
				) }
				checked={ attributes.styleHoverParent === true }
				onChange={ ( next ) =>
					setAttributes( { styleHoverParent: next || undefined } )
				}
			/>
			<RangeControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ __( 'Deckkraft bei Hover', 'cf65-blocks' ) }
				value={ parseNumber( attributes.styleOpacityHover ) }
				initialPosition={ 1 }
				min={ 0 }
				max={ 1 }
				step={ 0.05 }
				allowReset
				onChange={ ( next ) =>
					setAttributes( {
						styleOpacityHover:
							typeof next === 'number'
								? String( next )
								: undefined,
					} )
				}
			/>
		</PanelBody>
	);
}
