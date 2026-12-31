/**
 * Längeneingabe: Regler, Zahl und Einheit → String wie `32px`.
 *
 * Verwendet nur stabile Komponenten (kein __experimentalUnitControl).
 * Ungültige Eingaben werden zusätzlich serverseitig verworfen.
 */
import {
	Flex,
	FlexBlock,
	FlexItem,
	RangeControl,
	SelectControl,
	TextControl,
} from '@wordpress/components';
import { useContext, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

import { ControlHeader, LabelShown, ResetButton } from './control-header';

export const UNITS = [ 'px', 'em', 'rem', '%', 'vw', 'vh' ];
const PARSE = /^(-?(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+))(px|em|rem|%|vw|vh)$/;

/**
 * @param {string|undefined} value Länge, z. B. `2rem`.
 * @return {{ number: string, unit: string }} Zerlegt.
 */
export function parseLength( value ) {
	if ( value === '0' ) {
		return { number: '0', unit: 'px' };
	}
	const match = typeof value === 'string' ? PARSE.exec( value ) : null;
	return match
		? { number: match[ 1 ], unit: match[ 2 ] }
		: { number: '', unit: 'px' };
}

/** Bereich des Reglers pro Einheit; ins Zahlenfeld passt jeder Wert. */
const SLIDER_MAX = { px: 100, em: 10, rem: 10, '%': 100, vw: 100, vh: 100 };

/**
 * @param {Object}                           props
 * @param {string}                           [props.label]     Beschriftung.
 * @param {string|undefined}                 props.value       Aktueller Wert.
 * @param {(next: string|undefined) => void} props.onChange    Erhält String oder undefined.
 * @param {string}                           [props.inherited] Wert, der ohne eigene Angabe gilt (Platzhalter).
 * @param {number}                           [props.maxPx]     Ende des Reglers bei `px`.
 * @param {boolean}                          [props.negative]  Regler auch für negative Werte.
 * @param {boolean}                          [props.slider]    Regler anzeigen (Standard: ja).
 * @param {boolean}                          [props.compact]   Eine Zeile mit Icon, Einheit hinten, ohne Zurücksetzen.
 * @param {Element}                          [props.icon]      Icon bei `compact`.
 * @param {Element}                          [props.tools]     Umschalter neben der Beschriftung.
 * @param {string[]}                         [props.units]     Einheiten zur Auswahl.
 * @return {Element} Control.
 */
export default function LengthControl( {
	label = __( 'Wert', 'cf65-blocks' ),
	value,
	onChange,
	inherited,
	maxPx = SLIDER_MAX.px,
	negative = false,
	slider = true,
	compact = false,
	icon,
	tools,
	units = UNITS,
} ) {
	const labelShown = useContext( LabelShown );
	// Einheit, die vor der Zahl gewählt wurde.
	const [ pickedUnit, setPickedUnit ] = useState();
	const { number, unit: valueUnit } = parseLength( value );
	const fallback = parseLength( inherited );
	const unit = number === '' ? ( pickedUnit ?? fallback.unit ) : valueUnit;

	const update = ( nextNumber, nextUnit ) =>
		onChange(
			nextNumber === '' ? undefined : `${ nextNumber }${ nextUnit }`
		);

	// CSS-Variablen (z. B. Breite des Themes) sind keine Zahl.
	const isVariable = Boolean( value ) && number === '';
	let placeholder = fallback.unit === unit ? fallback.number : '';
	if ( isVariable ) {
		placeholder = __( 'Theme', 'cf65-blocks' );
	}

	const unitControl = (
		<SelectControl
			__nextHasNoMarginBottom
			__next40pxDefaultSize
			label={ __( 'Einheit', 'cf65-blocks' ) }
			hideLabelFromVision
			value={ unit }
			options={ units.map( ( u ) => ( { label: u, value: u } ) ) }
			onChange={ ( next ) => {
				setPickedUnit( next );
				update( number, next );
			} }
		/>
	);
	const numberControl = (
		<TextControl
			__nextHasNoMarginBottom
			__next40pxDefaultSize
			label={ label }
			hideLabelFromVision={ slider }
			type="number"
			step="any"
			placeholder={ placeholder }
			value={ number }
			onChange={ ( next ) => update( next, unit ) }
		/>
	);

	if ( ! slider ) {
		return (
			<Flex align="flex-end">
				<FlexBlock>{ numberControl }</FlexBlock>
				<FlexItem>{ unitControl }</FlexItem>
			</Flex>
		);
	}

	const max = unit === 'px' ? maxPx : SLIDER_MAX[ unit ];
	const current = number === '' ? undefined : Number( number );
	const range = (
		<RangeControl
			__nextHasNoMarginBottom
			__next40pxDefaultSize
			label={ sprintf(
				/* translators: %s: Name der Einstellung, z. B. „Breite“. */
				__( '%s, Regler', 'cf65-blocks' ),
				label
			) }
			hideLabelFromVision
			withInputField={ false }
			value={ current }
			initialPosition={
				fallback.unit === unit ? Number( fallback.number ) : 0
			}
			min={ Math.min( negative ? -max : 0, current ?? 0 ) }
			max={ Math.max( max, current ?? 0 ) }
			step={ unit === 'em' || unit === 'rem' ? 0.1 : 1 }
			onChange={ ( next ) => update( String( next ), unit ) }
		/>
	);

	if ( compact ) {
		return (
			<div className="cf65-length__side">
				{ icon }
				{ range }
				{ numberControl }
				{ unitControl }
			</div>
		);
	}
	return (
		<div className="cf65-control cf65-length">
			{ ! labelShown && (
				<ControlHeader label={ label }>{ tools }</ControlHeader>
			) }
			<div className="cf65-length__tools">
				{ value && (
					<ResetButton onClick={ () => onChange( undefined ) } />
				) }
				{ unitControl }
			</div>
			<div className="cf65-length__row">
				{ range }
				{ numberControl }
			</div>
		</div>
	);
}
