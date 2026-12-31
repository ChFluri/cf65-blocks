/**
 * Auswahl als Reihe von Icon-Knöpfen. Optionen ohne Icon ergeben eine Liste.
 */
import { Button, SelectControl } from '@wordpress/components';
import { useContext } from '@wordpress/element';

import { ControlHeader, LabelShown } from './control-header';

/**
 * Nochmaliges Anklicken der gewählten Option setzt auf „Standard“ zurück.
 *
 * @param {Object}                                                props
 * @param {string}                                                props.label    Beschriftung.
 * @param {string|undefined}                                      props.value    Wert.
 * @param {Array<{label: string, value: string, icon?: Element}>} props.options  Optionen; '' = Standard.
 * @param {(next: string|undefined) => void}                      props.onChange Setter (Standard → undefined).
 * @param {Element}                                               [props.tools]  Umschalter neben der Beschriftung.
 * @return {Element} Control.
 */
export default function ChoiceControl( {
	label,
	value,
	options,
	onChange,
	tools,
} ) {
	const labelShown = useContext( LabelShown );
	const choices = options.filter( ( option ) => option.value !== '' );
	const header = ! labelShown && (
		<ControlHeader label={ label }>{ tools }</ControlHeader>
	);

	if ( ! choices.every( ( option ) => option.icon ) ) {
		return (
			<div className="cf65-control">
				{ header }
				<SelectControl
					__nextHasNoMarginBottom
					__next40pxDefaultSize
					label={ label }
					hideLabelFromVision
					value={ value ?? '' }
					options={ options }
					onChange={ ( next ) =>
						onChange( next === '' ? undefined : next )
					}
				/>
			</div>
		);
	}
	return (
		<div className="cf65-control">
			{ header }
			<div role="group" aria-label={ label } className="cf65-choice">
				{ choices.map( ( option ) => (
					<Button
						key={ option.value }
						icon={ option.icon }
						label={ option.label }
						isPressed={ value === option.value }
						onClick={ () =>
							onChange(
								value === option.value
									? undefined
									: option.value
							)
						}
					/>
				) ) }
			</div>
		</div>
	);
}
