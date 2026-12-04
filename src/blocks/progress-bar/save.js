/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): `<div>` mit Kopfzeile
 * (Bezeichnung, Prozentwert als Text) und dem Balken (dekorativ,
 * `aria-hidden`; der Wert steht im Text). Der Wert steuert die Breite über
 * `--cf65-progress`. Animation und Direktiven ergänzt der Server zur
 * Laufzeit (RevealRenderer). Änderungen erfordern eine neue Fixture unter
 * tests/fixtures/blocks/progress-bar/ und eine `deprecated`-Definition.
 */
import { RichText, useBlockProps } from '@wordpress/block-editor';

import { clampProgress, progressText } from '../../components/progress';
import { blockClassName } from '../../extensions/unique-id';

export const HEADER_CLASS = 'cf65-progress-bar__header';
export const LABEL_CLASS = 'cf65-progress-bar__label';
export const VALUE_CLASS = 'cf65-progress-bar__value';
export const TRACK_CLASS = 'cf65-progress-bar__track';
export const FILL_CLASS = 'cf65-progress-bar__fill';

/**
 * @param {boolean} showValue Prozentzahl sichtbar.
 * @return {string} Klassen des Werts.
 */
export const valueClassName = ( showValue ) =>
	showValue ? VALUE_CLASS : `${ VALUE_CLASS } cf65-sr-only`;

export default function save( { attributes } ) {
	const { uniqueId, label, value, showValue } = attributes;
	return (
		<div
			{ ...useBlockProps.save( {
				className: blockClassName( 'progress-bar', uniqueId ),
				style: { '--cf65-progress': String( clampProgress( value ) ) },
			} ) }
		>
			<div className={ HEADER_CLASS }>
				{ ! RichText.isEmpty( label ) && (
					<RichText.Content
						tagName="span"
						className={ LABEL_CLASS }
						value={ label }
					/>
				) }
				<span className={ valueClassName( showValue ) }>
					{ progressText( value ) }
				</span>
			</div>
			<div className={ TRACK_CLASS } aria-hidden="true">
				<div className={ FILL_CLASS } />
			</div>
		</div>
	);
}
