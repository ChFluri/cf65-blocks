/**
 * Ein Bedienelement für zwei Attribute: normal und bei Hover.
 */
import { useState } from '@wordpress/element';

import { HoverToggle } from './control-header';

/**
 * @typedef {Object} HoverFieldState
 * @property {string}                           name      Attribut im gewählten Zustand.
 * @property {string|undefined}                 value     Wert im gewählten Zustand.
 * @property {(next: string|undefined) => void} onChange  Setter.
 * @property {string|undefined}                 inherited Wert, der ohne eigenen Hover-Wert gilt.
 * @property {Element}                          tools     Umschalter neben der Beschriftung.
 */

/**
 * @param {Object}                              props
 * @param {string}                              props.attribute     Attribut; bei Hover mit Endung `Hover`.
 * @param {Object}                              props.attributes    Block-Attribute.
 * @param {(attrs: Object) => void}             props.setAttributes Setter.
 * @param {(field: HoverFieldState) => Element} props.children      Render-Funktion.
 * @return {Element} Bedienelement mit Umschalter.
 */
export default function HoverField( {
	attribute,
	attributes,
	setAttributes,
	children,
} ) {
	const [ isHover, setIsHover ] = useState( false );
	const hover = `${ attribute }Hover`;
	const name = isHover ? hover : attribute;
	return children( {
		name,
		value: attributes[ name ],
		onChange: ( next ) => setAttributes( { [ name ]: next } ),
		inherited: isHover ? attributes[ attribute ] : undefined,
		tools: (
			<HoverToggle
				active={ isHover }
				onChange={ setIsHover }
				hasValue={ !! attributes[ hover ] }
			/>
		),
	} );
}
