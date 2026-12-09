/**
 * Feld-Picker (UMSETZPLAN Kap. 3.6): Auswahl eines Feldes, gruppiert nach
 * Quelle und Provider (z. B. „Archiv-Begriff: ACF“ im Template-Editor). Der
 * statische Wert des Blocks bleibt als Fallback erhalten.
 */
import { SelectControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import {
	CURRENT_POST,
	CURRENT_TERM,
	bindingFromValue,
	bindingValue,
	normalizeBinding,
	optionValue,
} from './binding';
import { isPanelHidden } from '../editor/roles';
import { useDynamicFields } from './hooks';

/**
 * @param {Object}                                          props
 * @param {string}                                          props.kind         `image`, `link` oder `text`.
 * @param {Object|undefined}                                [props.binding]    Aktuelle Bindung.
 * @param {(next: Object|undefined, label: string) => void} props.onChange     Neue Bindung (oder undefined) und Feldname.
 * @param {string}                                          [props.postType]   Post-Typ aus dem Block-Kontext.
 * @param {string}                                          [props.emptyLabel] Text der leeren Option.
 * @param {string}                                          [props.help]       Eigener Hilfetext.
 * @param {string}                                          [props.label]      Eigene Beschriftung.
 * @return {Element} Control.
 */
function FieldSelect( {
	kind,
	binding,
	onChange,
	postType,
	emptyLabel,
	help: customHelp,
	label,
} ) {
	const fields = useDynamicFields( kind, postType ?? '' );
	const value = bindingValue( binding );
	const providers =
		fields.status === 'ready' && Array.isArray( fields.value?.providers )
			? fields.value.providers
			: [];

	const valueOf = ( group, field ) =>
		optionValue( group.source ?? CURRENT_POST, group.id, field.name );
	const multipleSources =
		new Set( providers.map( ( group ) => group.source ?? CURRENT_POST ) )
			.size > 1;
	const groupLabel = ( group ) =>
		multipleSources && group.sourceLabel
			? `${ group.sourceLabel }: ${ group.label }`
			: group.label;

	const known = providers.some( ( group ) =>
		group.fields?.some( ( field ) => valueOf( group, field ) === value )
	);

	const labelOf = ( selected ) => {
		for ( const group of providers ) {
			const field = group.fields?.find(
				( entry ) => valueOf( group, entry ) === selected
			);
			if ( field ) {
				return field.label;
			}
		}
		return '';
	};

	let help =
		customHelp ??
		__(
			'Optional: Wert aus dem aktuellen Beitrag, auch im Query Loop.',
			'cf65-blocks'
		);
	if ( fields.status === 'error' ) {
		help = __( 'Felder konnten nicht geladen werden.', 'cf65-blocks' );
	} else if ( normalizeBinding( binding )?.source === CURRENT_TERM ) {
		help = __(
			'Wert aus dem Begriff der Archivseite (Kategorie, Schlagwort …). Ausserhalb von Archiven und wenn er leer ist, gilt der statische Wert.',
			'cf65-blocks'
		);
	} else if ( value ) {
		help = __(
			'Wert aus dem aktuellen Beitrag. Ist er leer, gilt der statische Wert.',
			'cf65-blocks'
		);
	}

	return (
		<SelectControl
			__nextHasNoMarginBottom
			__next40pxDefaultSize
			className="cf65-dynamic-control"
			label={ label ?? __( 'Dynamischer Wert', 'cf65-blocks' ) }
			value={ value }
			disabled={ fields.status === 'loading' }
			onChange={ ( next ) =>
				onChange( bindingFromValue( next ), labelOf( next ) )
			}
			help={ help }
		>
			<option value="">
				{ fields.status === 'loading'
					? __( 'Wird geladen …', 'cf65-blocks' )
					: ( emptyLabel ??
						__( 'Kein (statischer Wert)', 'cf65-blocks' ) ) }
			</option>
			{ providers.map( ( group ) => (
				<optgroup
					key={ `${ group.source ?? CURRENT_POST }|${ group.id }` }
					label={ groupLabel( group ) }
				>
					{ group.fields.map( ( field ) => (
						<option
							key={ field.name }
							value={ valueOf( group, field ) }
						>
							{ field.label }
						</option>
					) ) }
				</optgroup>
			) ) }
			{ value && ! known && fields.status !== 'loading' && (
				<option value={ value }>
					{ __( 'Nicht verfügbares Feld', 'cf65-blocks' ) }
				</option>
			) }
		</SelectControl>
	);
}

/**
 * Feld-Picker; fehlt, wenn der Role Manager „Dynamische Werte“ ausblendet.
 * Mit `always` (Feldvergleich der Bedingten Anzeige) immer sichtbar.
 *
 * @param {Object}  props          Wie FieldSelect.
 * @param {boolean} [props.always] Unabhängig vom Role Manager zeigen.
 * @return {Element|null} Control.
 */
export default function DynamicControl( { always = false, ...props } ) {
	if ( ! always && isPanelHidden( 'dynamic' ) ) {
		return null;
	}
	return <FieldSelect { ...props } />;
}
