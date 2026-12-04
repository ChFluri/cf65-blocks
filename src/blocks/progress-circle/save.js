/**
 * Markup-Vertrag v1 (UMSETZPLAN Kap. 2.2, Schicht 1): `<div>` mit Grafik
 * (SVG, dekorativ, `aria-hidden`; zwei Kreise mit `pathLength="100"`) und
 * dem Prozentwert als Text darin (bei 0 % ohne Füllkreis, sonst zeigt das
 * runde Linienende einen Punkt), darunter die Bezeichnung. Der Wert steuert
 * die Füllung über `--cf65-progress`; die Linienstärke ist Teil der SVG.
 * Animation und Direktiven ergänzt der Server zur Laufzeit (RevealRenderer).
 * Änderungen erfordern eine neue Fixture unter
 * tests/fixtures/blocks/progress-circle/ und eine `deprecated`-Definition.
 */
import { RichText, useBlockProps } from '@wordpress/block-editor';

import { clampProgress, progressText } from '../../components/progress';
import { blockClassName } from '../../extensions/unique-id';

export const GRAPHIC_CLASS = 'cf65-progress-circle__graphic';
export const VALUE_CLASS = 'cf65-progress-circle__value';
export const LABEL_CLASS = 'cf65-progress-circle__label';

/**
 * @param {unknown} thickness Attribut `thickness`.
 * @return {number} Linienstärke 1–25 (SVG-Einheiten bei 100 Breite).
 */
export function safeThickness( thickness ) {
	const number = Math.round( Number( thickness ) );
	return Number.isFinite( number )
		? Math.min( 25, Math.max( 1, number ) )
		: 8;
}

/**
 * Grafik (auch im Editor).
 *
 * @param {Object}  props
 * @param {unknown} props.value     Attribut `value`.
 * @param {unknown} props.thickness Attribut `thickness`.
 * @param {boolean} props.showValue Prozentzahl sichtbar.
 * @return {Element} Grafik.
 */
export function Graphic( { value, thickness, showValue } ) {
	const stroke = safeThickness( thickness );
	const circle = {
		cx: '50',
		cy: '50',
		r: String( 50 - stroke / 2 ),
		strokeWidth: String( stroke ),
	};
	return (
		<div className={ GRAPHIC_CLASS }>
			<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
				<circle className="cf65-progress-circle__track" { ...circle } />
				{ clampProgress( value ) > 0 && (
					<circle
						className="cf65-progress-circle__fill"
						{ ...circle }
						pathLength="100"
					/>
				) }
			</svg>
			<span
				className={
					showValue ? VALUE_CLASS : `${ VALUE_CLASS } cf65-sr-only`
				}
			>
				{ progressText( value ) }
			</span>
		</div>
	);
}

export default function save( { attributes } ) {
	const { uniqueId, label, value, thickness, showValue } = attributes;
	return (
		<div
			{ ...useBlockProps.save( {
				className: blockClassName( 'progress-circle', uniqueId ),
				style: { '--cf65-progress': String( clampProgress( value ) ) },
			} ) }
		>
			<Graphic
				value={ value }
				thickness={ thickness }
				showValue={ showValue }
			/>
			{ ! RichText.isEmpty( label ) && (
				<RichText.Content
					tagName="p"
					className={ LABEL_CLASS }
					value={ label }
				/>
			) }
		</div>
	);
}
