/**
 * Maximale Inhaltsbreite eines Abschnitts, frei oder wie im Theme.
 */
import { Button } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import LengthControl from './length-control';
import ResponsiveControl from './responsive-control';

/** Breiten des Themes als Variablen (styles.scss). */
const THEME_WIDTHS = [
	[ 'var(--cf65-content-size)', __( 'Theme normal', 'cf65-blocks' ) ],
	[ 'var(--cf65-wide-size)', __( 'Theme weit', 'cf65-blocks' ) ],
];

/**
 * Maximale Breite des Inhalts, frei oder wie im Theme.
 *
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Control.
 */
export default function ContentWidth( { attributes, setAttributes } ) {
	const label = __( 'Maximale Inhaltsbreite', 'cf65-blocks' );
	return (
		<ResponsiveControl
			label={ label }
			value={ attributes.contentWidth }
			onChange={ ( next ) => setAttributes( { contentWidth: next } ) }
		>
			{ ( value, onChange, inherited ) => (
				<>
					<LengthControl
						label={ label }
						value={ value }
						onChange={ onChange }
						inherited={ inherited }
						maxPx={ 1600 }
					/>
					<div className="cf65-segments cf65-segments--below">
						{ THEME_WIDTHS.map( ( [ width, text ] ) => (
							<Button
								key={ width }
								isPressed={ value === width }
								onClick={ () =>
									onChange(
										value === width ? undefined : width
									)
								}
							>
								{ text }
							</Button>
						) ) }
					</div>
					<p className="components-base-control__help">
						{ __(
							'Für Abschnitte in weiter oder voller Breite: Der Hintergrund bleibt breit, die Spalten werden schmaler.',
							'cf65-blocks'
						) }
					</p>
				</>
			) }
		</ResponsiveControl>
	);
}
