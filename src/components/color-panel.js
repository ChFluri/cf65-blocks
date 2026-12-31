/**
 * Panel mit Farbfeldern. Gleiche Props wie `PanelColorSettings`, zusätzlich
 * `hover` pro Farbe für den Umschalter neben der Beschriftung.
 */
import { ColorPalette } from '@wordpress/block-editor';
import { Button, Dropdown, PanelBody } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

import { ControlHeader, HoverToggle, ResetButton } from './control-header';

/**
 * @param {Object}                                      props
 * @param {string}                                      props.label    Beschriftung.
 * @param {string|undefined}                            props.value    Farbe.
 * @param {(next: string|undefined) => void}            props.onChange Setter.
 * @param {{value: string|undefined, onChange: Object}} [props.hover]  Farbe bei Hover.
 * @return {Element} Farbfeld.
 */
export function ColorField( { label, value, onChange, hover } ) {
	const [ isHover, setIsHover ] = useState( false );
	const current = hover && isHover ? hover : { value, onChange };
	const name =
		hover && isHover
			? sprintf(
					/* translators: %s: Name der Farbe, z. B. „Text“. */
					__( '%s (Hover)', 'cf65-blocks' ),
					label
				)
			: label;

	return (
		<div className="cf65-control cf65-color">
			<ControlHeader label={ label }>
				{ hover && (
					<HoverToggle
						active={ isHover }
						onChange={ setIsHover }
						hasValue={ !! hover.value }
					/>
				) }
				{ current.value && (
					<span className="cf65-control__end">
						<ResetButton
							onClick={ () => current.onChange( undefined ) }
						/>
					</span>
				) }
			</ControlHeader>
			<Dropdown
				className="cf65-color__dropdown"
				popoverProps={ { placement: 'left-start', offset: 24 } }
				renderToggle={ ( { isOpen, onToggle } ) => (
					<Button
						className="cf65-color__bar"
						aria-expanded={ isOpen }
						aria-label={ name }
						onClick={ onToggle }
					>
						<span
							className={ `cf65-color__swatch${
								current.value ? '' : ' is-empty'
							}` }
							style={ { backgroundColor: current.value } }
						/>
						<span className="cf65-color__value">
							{ current.value }
						</span>
					</Button>
				) }
				renderContent={ () => (
					<div className="cf65-color__popover">
						<ColorPalette
							value={ current.value }
							onChange={ current.onChange }
							enableAlpha
						/>
					</div>
				) }
			/>
		</div>
	);
}

/**
 * @param {Object}   props
 * @param {string}   props.title         Titel.
 * @param {Object[]} props.colorSettings Farben: `{ label, value, onChange, hover? }`.
 * @param {boolean}  [props.initialOpen] Anfangs offen (Standard: ja).
 * @param {Element}  [props.children]    Weitere Bedienelemente.
 * @return {Element} Panel.
 */
export default function ColorPanel( {
	title,
	colorSettings,
	initialOpen = true,
	children,
} ) {
	return (
		<PanelBody title={ title } initialOpen={ initialOpen }>
			{ colorSettings.map( ( setting ) => (
				<ColorField key={ setting.label } { ...setting } />
			) ) }
			{ children }
		</PanelBody>
	);
}
