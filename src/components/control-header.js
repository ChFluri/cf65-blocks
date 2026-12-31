/**
 * Kopfzeile eines Bedienelements: Beschriftung und Umschalter daneben.
 */
import { Button } from '@wordpress/components';
import { createContext } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

import { hoverIcon, resetIcon } from './control-icons';

/**
 * true, wenn ein umgebendes Element (z. B. ResponsiveControl) die
 * Beschriftung schon anzeigt.
 */
export const LabelShown = createContext( false );

/**
 * @param {Object}  props
 * @param {string}  props.label      Beschriftung (nur sichtbar; das Feld selbst braucht einen eigenen Namen).
 * @param {Element} [props.children] Umschalter neben der Beschriftung.
 * @return {Element} Kopfzeile.
 */
export function ControlHeader( { label, children } ) {
	return (
		<div className="cf65-control__header">
			<span className="cf65-control__label" aria-hidden="true">
				{ label }
			</span>
			{ children }
		</div>
	);
}

/**
 * Umschalter zwischen normalem Zustand und Hover.
 *
 * @param {Object}                    props
 * @param {boolean}                   props.active   Hover wird bearbeitet.
 * @param {(active: boolean) => void} props.onChange Setter.
 * @param {boolean}                   props.hasValue Für Hover ist ein Wert gesetzt.
 * @return {Element} Knopf.
 */
export function HoverToggle( { active, onChange, hasValue } ) {
	return (
		<Button
			className={ `cf65-control__tool cf65-control__hover${
				hasValue ? ' has-value' : ''
			}` }
			size="small"
			icon={ hoverIcon }
			label={
				active
					? __( 'Hover (aktiv)', 'cf65-blocks' )
					: __( 'Hover bearbeiten', 'cf65-blocks' )
			}
			isPressed={ active }
			onClick={ () => onChange( ! active ) }
		/>
	);
}

/**
 * @param {Object}     props
 * @param {() => void} props.onClick Löscht den Wert.
 * @return {Element} Knopf.
 */
export function ResetButton( { onClick } ) {
	return (
		<Button
			className="cf65-control__tool cf65-control__reset"
			size="small"
			icon={ resetIcon }
			label={ __( 'Zurücksetzen', 'cf65-blocks' ) }
			onClick={ onClick }
		/>
	);
}
