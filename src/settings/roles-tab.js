/**
 * Tab „Rollen“ (Role Manager, UMSETZPLAN E20): pro Rolle erlaubte Blöcke
 * und sichtbare Panels im Editor.
 */
import {
	Button,
	CheckboxControl,
	Notice,
	SelectControl,
} from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

import { isAllowed, setAllowed } from './roles';

/** Ausblendbare Panels (Reihenfolge wie im Editor). */
const PANELS = [
	{
		key: 'dynamic',
		label: __( 'Dynamische Werte', 'cf65-blocks' ),
	},
	{
		key: 'conditions',
		label: __( 'Bedingte Anzeige', 'cf65-blocks' ),
	},
	{
		key: 'blockStyles',
		label: __( 'Block-Stile, Stile kopieren/einfügen', 'cf65-blocks' ),
	},
	{
		key: 'shapes',
		label: __( 'Formen (Trenner, Bildform)', 'cf65-blocks' ),
	},
	{
		key: 'motion',
		label: __( 'Bewegungseffekte', 'cf65-blocks' ),
	},
	{
		key: 'transform',
		label: __( 'Transformieren', 'cf65-blocks' ),
	},
	{
		key: 'customCss',
		label: __( 'Eigenes CSS', 'cf65-blocks' ),
	},
];

/**
 * @param {Object}                 props
 * @param {Object}                 props.roles     Sperrlisten pro Rolle.
 * @param {Array}                  props.roleList  Rollen `{slug, name}`.
 * @param {Array}                  props.blockList Blöcke `{name, title}`.
 * @param {(next: Object) => void} props.onChange  Setter.
 * @return {Element} Tab.
 */
export default function RolesTab( { roles, roleList, blockList, onChange } ) {
	const [ role, setRole ] = useState( roleList[ 0 ]?.slug ?? '' );
	if ( ! role ) {
		return null;
	}
	const set = ( kind, items, allowed ) =>
		onChange( setAllowed( roles, role, kind, items, allowed ) );
	const names = blockList.map( ( { name } ) => name );

	return (
		<>
			<p>
				{ __(
					'Legt fest, was Personen mit dieser Rolle im Editor sehen. Gesperrte Blöcke fehlen beim Einfügen, vorhandene bleiben bearbeitbar. Ausgeblendete Einstellungen wirken weiter, wenn sie schon gesetzt sind. Hat jemand mehrere Rollen, gilt die grosszügigste.',
					'cf65-blocks'
				) }
			</p>
			<SelectControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ __( 'Rolle', 'cf65-blocks' ) }
				value={ role }
				options={ roleList.map( ( { slug, name } ) => ( {
					value: slug,
					label: name,
				} ) ) }
				onChange={ setRole }
			/>
			{ role === 'administrator' && (
				<Notice status="warning" isDismissible={ false }>
					{ __(
						'Gilt auch für Administratoren, auch für Sie selbst.',
						'cf65-blocks'
					) }
				</Notice>
			) }
			<h2>{ __( 'Einstellungen im Editor', 'cf65-blocks' ) }</h2>
			<div className="cf65-settings__checks">
				{ PANELS.map( ( { key, label } ) => (
					<CheckboxControl
						key={ key }
						__nextHasNoMarginBottom
						label={ label }
						checked={ isAllowed( roles, role, 'panels', key ) }
						onChange={ ( next ) => set( 'panels', [ key ], next ) }
					/>
				) ) }
			</div>
			<h2>{ __( 'Blöcke', 'cf65-blocks' ) }</h2>
			<div className="cf65-settings__add">
				<Button
					variant="secondary"
					size="compact"
					onClick={ () => set( 'blocks', names, true ) }
				>
					{ __( 'Alle erlauben', 'cf65-blocks' ) }
				</Button>
				<Button
					variant="secondary"
					size="compact"
					onClick={ () => set( 'blocks', names, false ) }
				>
					{ __( 'Alle sperren', 'cf65-blocks' ) }
				</Button>
			</div>
			<div className="cf65-settings__checks">
				{ blockList.map( ( { name, title } ) => (
					<CheckboxControl
						key={ name }
						__nextHasNoMarginBottom
						label={ title }
						checked={ isAllowed( roles, role, 'blocks', name ) }
						onChange={ ( next ) => set( 'blocks', [ name ], next ) }
					/>
				) ) }
			</div>
		</>
	);
}
