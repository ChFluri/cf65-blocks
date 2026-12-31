/**
 * Länge gemeinsam oder einzeln für vier Seiten bzw. Ecken.
 *
 * Gemeinsame und einzelne Werte sind eigene Attribute; im CSS stehen die
 * einzelnen nach den gemeinsamen und gewinnen auf demselben Gerät.
 */
import { Button } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

import { inheritedLength, withDeviceValue } from './cascade';
import { ControlHeader, LabelShown, ResetButton } from './control-header';
import { cornersIcon, sidesIcon } from './control-icons';
import DeviceSwitch, { useDevice } from './device-switch';
import LengthControl from './length-control';

/**
 * @param {Object}                     props
 * @param {string}                     props.label         Beschriftung.
 * @param {import('./cascade').Side[]} [props.shared]      Gemeinsame Werte; ohne sie sind immer alle Seiten sichtbar.
 * @param {import('./cascade').Side[]} props.sides         Seiten oder Ecken.
 * @param {boolean}                    [props.responsive]  Werte pro Gerät (Standard: ja).
 * @param {boolean}                    [props.corners]     Ecken statt Seiten.
 * @param {number}                     [props.maxPx]       Ende des Reglers bei `px`.
 * @param {boolean}                    [props.negative]    Regler auch für negative Werte.
 * @param {Object}                     props.attributes    Attribute.
 * @param {(attrs: Object) => void}    props.setAttributes Setter.
 * @return {Element} Control.
 */
export default function SidesControl( {
	label,
	shared = [],
	sides,
	responsive = true,
	corners = false,
	negative,
	maxPx,
	attributes,
	setAttributes,
} ) {
	const current = useDevice();
	const device = responsive ? current : 'desktop';
	const hasSides = sides.some(
		( side ) => attributes[ side.attribute ] !== undefined
	);
	const [ opened, setOpened ] = useState( false );
	const single = ! shared.length || hasSides || opened;
	const fields = single ? sides : shared;
	const all = [ ...shared, ...sides ];

	const perDevice = ( side ) => responsive && ! side.plain;
	const read = ( side, key = device ) =>
		perDevice( side )
			? attributes[ side.attribute ]?.[ key ]
			: attributes[ side.attribute ];
	const write = ( side, next ) => ( {
		[ side.attribute ]: perDevice( side )
			? withDeviceValue( attributes[ side.attribute ], device, next )
			: next,
	} );
	const has = ( key ) =>
		all.some( ( side ) => read( side, key ) !== undefined );

	const toggle = () => {
		setOpened( ! single );
		if ( hasSides ) {
			setAttributes(
				Object.fromEntries(
					sides.map( ( { attribute } ) => [ attribute, undefined ] )
				)
			);
		}
	};
	let toggleLabel = corners
		? __( 'Ecken einzeln einstellen', 'cf65-blocks' )
		: __( 'Seiten einzeln einstellen', 'cf65-blocks' );
	if ( single ) {
		toggleLabel = __(
			'Gemeinsam einstellen (entfernt die einzelnen Werte)',
			'cf65-blocks'
		);
	}

	return (
		<div role="group" aria-label={ label } className="cf65-control">
			<ControlHeader label={ label }>
				{ fields.some( perDevice ) && (
					<DeviceSwitch device={ device } has={ has } />
				) }
				<span className="cf65-control__end">
					{ has( device ) && (
						<ResetButton
							onClick={ () =>
								setAttributes(
									Object.assign(
										{},
										...all.map( ( side ) =>
											write( side, undefined )
										)
									)
								)
							}
						/>
					) }
					{ shared.length > 0 && (
						<Button
							className="cf65-control__tool cf65-control__sides"
							size="small"
							icon={ corners ? cornersIcon : sidesIcon }
							label={ toggleLabel }
							isPressed={ single }
							onClick={ toggle }
						/>
					) }
				</span>
			</ControlHeader>
			<LabelShown.Provider value={ true }>
				{ fields.map( ( side ) => (
					<LengthControl
						key={ side.attribute }
						label={
							side.label ? `${ label }, ${ side.label }` : label
						}
						icon={ side.icon }
						compact
						negative={ negative }
						maxPx={ maxPx }
						value={ read( side ) }
						inherited={ inheritedLength(
							attributes,
							side,
							device,
							responsive
						) }
						onChange={ ( next ) =>
							setAttributes( write( side, next ) )
						}
					/>
				) ) }
			</LabelShown.Provider>
		</div>
	);
}
