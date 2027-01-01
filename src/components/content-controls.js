/**
 * Gemeinsame Einstellungen für den Inhalt einer Box: Mindesthöhe, Lage der
 * Blöcke, Inhaltsbreite, letzter Block unten.
 */
import { ToggleControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import ChoiceControl from './choice-control';
import {
	ACROSS_OPTIONS,
	POSITION_OPTIONS,
	spreadOptions,
	VERTICAL_OPTIONS,
} from './options';
import ResponsiveLength from './responsive-length';
import ResponsiveSelect from './responsive-select';

/**
 * @param {Object}                  props
 * @param {boolean}                 [props.height]      Mindesthöhe und senkrechte Lage zeigen.
 * @param {boolean}                 [props.spread]      Auch Verteilen anbieten.
 * @param {boolean}                 [props.width]       Maximale Inhaltsbreite zeigen.
 * @param {boolean}                 [props.last]        „Letzten Block nach unten“ zeigen.
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Bedienelemente.
 */
export default function ContentControls( {
	height = true,
	spread = true,
	width = true,
	last = true,
	attributes,
	setAttributes,
} ) {
	const props = { attributes, setAttributes };
	return (
		<>
			<ResponsiveSelect
				{ ...props }
				attribute="alignItems"
				label={ __( 'Blöcke waagrecht', 'cf65-blocks' ) }
				options={ ACROSS_OPTIONS }
			/>
			{ height && (
				<>
					<ResponsiveLength
						{ ...props }
						attribute="minHeight"
						label={ __( 'Mindesthöhe', 'cf65-blocks' ) }
					/>
					<ResponsiveSelect
						{ ...props }
						attribute="verticalAlign"
						label={ __( 'Vertikale Ausrichtung', 'cf65-blocks' ) }
						options={ [
							...VERTICAL_OPTIONS,
							...( spread ? spreadOptions( 'vertical' ) : [] ),
						] }
					/>
				</>
			) }
			{ width && (
				<ResponsiveLength
					{ ...props }
					attribute="contentWidth"
					label={ __( 'Maximale Inhaltsbreite', 'cf65-blocks' ) }
				/>
			) }
			{ width && attributes.contentWidth && (
				<ChoiceControl
					label={ __( 'Lage des Inhalts', 'cf65-blocks' ) }
					value={ attributes.contentPosition }
					options={ POSITION_OPTIONS }
					onChange={ ( next ) =>
						setAttributes( { contentPosition: next } )
					}
				/>
			) }
			{ last && (
				<ToggleControl
					__nextHasNoMarginBottom
					label={ __( 'Letzten Block nach unten', 'cf65-blocks' ) }
					help={ __(
						'Zum Beispiel Buttons in gleich hohen Karten auf einer Linie.',
						'cf65-blocks'
					) }
					checked={ attributes.lastToEnd === 'auto' }
					onChange={ ( checked ) =>
						setAttributes( {
							lastToEnd: checked ? 'auto' : undefined,
						} )
					}
				/>
			) }
		</>
	);
}

/** Nebeneinander gelten Verteilen, Inhaltsbreite und „letzter Block unten“ nicht. */
export const SIDE_RESET = {
	verticalAlign: undefined,
	contentWidth: undefined,
	contentPosition: undefined,
	lastToEnd: undefined,
};
