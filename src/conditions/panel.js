/**
 * Panel „Bedingte Anzeige“ (UMSETZPLAN Kap. 4.6): Regeln anlegen, ändern,
 * entfernen. Ausgewertet wird nur serverseitig beim Rendern; im Editor ist
 * der Block immer sichtbar.
 */
import {
	Button,
	CheckboxControl,
	FormTokenField,
	Notice,
	PanelBody,
	SelectControl,
	TextControl,
} from '@wordpress/components';
import { useSelect } from '@wordpress/data';
import { __, sprintf } from '@wordpress/i18n';

import DynamicControl from '../dynamic/dynamic-control';
import {
	cacheSensitivity,
	createRule,
	isComplete,
	isKnown,
	MAX_RULES,
	OPERATORS,
	OPERATORS_WITH_VALUE,
	readConditions,
	RULE_GROUPS,
	RULE_TYPES,
	writeConditions,
	ATTRIBUTE,
} from './rules';

const WEEKDAYS = [
	[ 1, __( 'Montag', 'cf65-blocks' ) ],
	[ 2, __( 'Dienstag', 'cf65-blocks' ) ],
	[ 3, __( 'Mittwoch', 'cf65-blocks' ) ],
	[ 4, __( 'Donnerstag', 'cf65-blocks' ) ],
	[ 5, __( 'Freitag', 'cf65-blocks' ) ],
	[ 6, __( 'Samstag', 'cf65-blocks' ) ],
	[ 7, __( 'Sonntag', 'cf65-blocks' ) ],
];

const QUERY = { per_page: 100, context: 'view' };

/**
 * Auswahllisten aus PHP (ConditionalDisplay::options()).
 *
 * @return {Object} Konfiguration.
 */
export function conditionsConfig() {
	return globalThis.window?.cf65BlocksConditions ?? {};
}

const common = { __nextHasNoMarginBottom: true, __next40pxDefaultSize: true };

/**
 * Mehrfachauswahl aus einer Liste `{value,label}` (Token mit Vorschlägen).
 *
 * @param {Object}                    props
 * @param {string}                    props.label    Beschriftung.
 * @param {Array<{value, label}>}     props.options  Optionen.
 * @param {Array<string|number>}      props.value    Gewählte Werte.
 * @param {(next: Array) => void}     props.onChange Neue Werte.
 * @param {(text: string) => unknown} [props.parse]  Freie Eingabe → Wert (oder null).
 * @return {Element} Control.
 */
function TokenSelect( { label, options, value, onChange, parse } ) {
	const labelOf = ( item ) =>
		options.find( ( option ) => option.value === item )?.label ??
		String( item );
	const valueOf = ( token ) => {
		const text = typeof token === 'string' ? token : token?.value;
		const match = options.find(
			( option ) =>
				option.label === text || String( option.value ) === text
		);
		if ( match ) {
			return match.value;
		}
		return parse ? parse( String( text ?? '' ).trim() ) : null;
	};
	return (
		<FormTokenField
			{ ...common }
			label={ label }
			value={ value.map( labelOf ) }
			suggestions={ options.map( ( option ) => option.label ) }
			onChange={ ( tokens ) =>
				onChange(
					[ ...new Set( tokens.map( valueOf ) ) ].filter(
						( item ) => item !== null && item !== undefined
					)
				)
			}
			__experimentalExpandOnFocus
		/>
	);
}

/**
 * Zahl aus freier Eingabe (`12` oder `#12`).
 *
 * @param {string} text Eingabe.
 * @return {number|null} ID.
 */
export function parseId( text ) {
	const match = /^#?(\d{1,18})$/.exec( text );
	const id = match ? Number( match[ 1 ] ) : 0;
	return Number.isSafeInteger( id ) && id > 0 ? id : null;
}

/**
 * Benutzerliste für Auswahlen (erste 100, die der Benutzer sehen darf).
 *
 * @return {Array<{value: number, label: string}>} Optionen.
 */
function useUsers() {
	return useSelect( ( select ) => {
		const users = select( 'core' ).getUsers( QUERY ) ?? [];
		return users.map( ( user ) => ( {
			value: user.id,
			label: `${ user.name } (#${ user.id })`,
		} ) );
	}, [] );
}

/**
 * Begriffe einer Taxonomie (erste 100).
 *
 * @param {string} taxonomy Taxonomie.
 * @return {Array<{value: number, label: string}>} Optionen.
 */
function useTerms( taxonomy ) {
	return useSelect(
		( select ) => {
			if ( ! taxonomy ) {
				return [];
			}
			const terms =
				select( 'core' ).getEntityRecords(
					'taxonomy',
					taxonomy,
					QUERY
				) ?? [];
			return terms.map( ( term ) => ( {
				value: term.id,
				label: `${ term.name } (#${ term.id })`,
			} ) );
		},
		[ taxonomy ]
	);
}

/**
 * @param {Object}                 props
 * @param {Object}                 props.rule     Regel.
 * @param {(next: Object) => void} props.onChange Neue Regel.
 * @return {Element} Control.
 */
function UserRule( { rule, onChange } ) {
	const users = useUsers();
	const key = rule.type === 'author' ? 'authors' : 'users';
	return (
		<TokenSelect
			label={
				rule.type === 'author'
					? __( 'Autoren', 'cf65-blocks' )
					: __( 'Benutzer', 'cf65-blocks' )
			}
			options={ users }
			value={ rule[ key ] }
			parse={ parseId }
			onChange={ ( next ) => onChange( { ...rule, [ key ]: next } ) }
		/>
	);
}

/**
 * @param {Object}                 props
 * @param {Object}                 props.rule     Regel.
 * @param {(next: Object) => void} props.onChange Neue Regel.
 * @return {Element} Controls.
 */
function TermRule( { rule, onChange } ) {
	const taxonomies = conditionsConfig().taxonomies ?? [];
	const current = taxonomies.find( ( tax ) => tax.value === rule.taxonomy );
	const terms = useTerms( current?.value ?? '' );
	return (
		<>
			<SelectControl
				{ ...common }
				label={ __( 'Taxonomie', 'cf65-blocks' ) }
				value={ rule.taxonomy }
				options={ [
					...( current
						? []
						: [
								{
									value: rule.taxonomy,
									label: rule.taxonomy || '–',
								},
							] ),
					...taxonomies,
				] }
				onChange={ ( taxonomy ) =>
					onChange( { ...rule, taxonomy, terms: [] } )
				}
			/>
			<TokenSelect
				label={ __( 'Begriffe (einer davon)', 'cf65-blocks' ) }
				options={ terms }
				value={ rule.terms }
				parse={ parseId }
				onChange={ ( next ) => onChange( { ...rule, terms: next } ) }
			/>
		</>
	);
}

/**
 * Felder einer Regel je Typ.
 *
 * @param {Object}                 props
 * @param {Object}                 props.rule     Regel (kanonisch).
 * @param {(next: Object) => void} props.onChange Neue Regel.
 * @param {string}                 props.postType Post-Typ aus dem Block-Kontext.
 * @return {Element|null} Controls.
 */
function RuleFields( { rule, onChange, postType } ) {
	const config = conditionsConfig();
	switch ( rule.type ) {
		case 'login':
			return (
				<SelectControl
					{ ...common }
					label={ __( 'Besucher ist', 'cf65-blocks' ) }
					value={ rule.state }
					options={ [
						{
							value: 'in',
							label: __( 'angemeldet', 'cf65-blocks' ),
						},
						{
							value: 'out',
							label: __( 'nicht angemeldet', 'cf65-blocks' ),
						},
					] }
					onChange={ ( state ) => onChange( { ...rule, state } ) }
				/>
			);
		case 'role':
			return (
				<TokenSelect
					label={ __( 'Rollen (eine davon)', 'cf65-blocks' ) }
					options={ config.roles ?? [] }
					value={ rule.roles }
					onChange={ ( roles ) => onChange( { ...rule, roles } ) }
				/>
			);
		case 'user':
		case 'author':
			return <UserRule rule={ rule } onChange={ onChange } />;
		case 'date':
			return (
				<>
					<TextControl
						{ ...common }
						type="datetime-local"
						label={ __( 'Von', 'cf65-blocks' ) }
						value={ rule.from ?? '' }
						onChange={ ( from ) =>
							onChange( { ...rule, from: from.slice( 0, 16 ) } )
						}
					/>
					<TextControl
						{ ...common }
						type="datetime-local"
						label={ __( 'Bis (exklusiv)', 'cf65-blocks' ) }
						value={ rule.to ?? '' }
						onChange={ ( to ) =>
							onChange( { ...rule, to: to.slice( 0, 16 ) } )
						}
						help={ __(
							'Zeitzone der Website. Ein Feld darf leer bleiben.',
							'cf65-blocks'
						) }
					/>
				</>
			);
		case 'weekday':
			return (
				<fieldset className="cf65-conditions__weekdays">
					<legend>{ __( 'Wochentage', 'cf65-blocks' ) }</legend>
					{ WEEKDAYS.map( ( [ day, label ] ) => (
						<CheckboxControl
							__nextHasNoMarginBottom
							key={ day }
							label={ label }
							checked={ rule.days.includes( day ) }
							onChange={ ( checked ) =>
								onChange( {
									...rule,
									days: checked
										? [ ...rule.days, day ]
										: rule.days.filter(
												( d ) => d !== day
											),
								} )
							}
						/>
					) ) }
				</fieldset>
			);
		case 'time':
			return (
				<div className="cf65-conditions__row">
					<TextControl
						{ ...common }
						type="time"
						label={ __( 'Von', 'cf65-blocks' ) }
						value={ rule.from }
						onChange={ ( from ) => onChange( { ...rule, from } ) }
					/>
					<TextControl
						{ ...common }
						type="time"
						label={ __( 'Bis', 'cf65-blocks' ) }
						value={ rule.to }
						onChange={ ( to ) => onChange( { ...rule, to } ) }
					/>
				</div>
			);
		case 'postType':
			return (
				<TokenSelect
					label={ __( 'Post-Typen', 'cf65-blocks' ) }
					options={ config.postTypes ?? [] }
					value={ rule.postTypes }
					onChange={ ( postTypes ) =>
						onChange( { ...rule, postTypes } )
					}
				/>
			);
		case 'postId':
			return (
				<TokenSelect
					label={ __( 'Beitrags-IDs', 'cf65-blocks' ) }
					options={ [] }
					value={ rule.ids }
					parse={ parseId }
					onChange={ ( ids ) => onChange( { ...rule, ids } ) }
				/>
			);
		case 'term':
			return <TermRule rule={ rule } onChange={ onChange } />;
		case 'template':
			return (
				<TokenSelect
					label={ __( 'Templates', 'cf65-blocks' ) }
					options={ config.templates ?? [] }
					value={ rule.templates }
					parse={ ( text ) =>
						/^[A-Za-z0-9_][A-Za-z0-9_./-]{0,99}$/.test( text ) &&
						! text.includes( '..' )
							? text
							: null
					}
					onChange={ ( templates ) =>
						onChange( { ...rule, templates } )
					}
				/>
			);
		case 'field':
			return (
				<>
					<DynamicControl
						always
						kind="text"
						label={ __( 'Feld', 'cf65-blocks' ) }
						binding={ rule.field }
						postType={ postType }
						emptyLabel={ __( 'Feld wählen …', 'cf65-blocks' ) }
						help={ __(
							'Feld des aktuellen Beitrags, auch im Query Loop.',
							'cf65-blocks'
						) }
						onChange={ ( field ) => onChange( { ...rule, field } ) }
					/>
					<SelectControl
						{ ...common }
						label={ __( 'Vergleich', 'cf65-blocks' ) }
						value={ rule.operator }
						options={ OPERATORS }
						onChange={ ( operator ) =>
							onChange( { ...rule, operator } )
						}
					/>
					{ OPERATORS_WITH_VALUE.includes( rule.operator ) && (
						<TextControl
							{ ...common }
							label={ __( 'Wert', 'cf65-blocks' ) }
							value={ rule.value ?? '' }
							maxLength={ 200 }
							onChange={ ( value ) =>
								onChange( { ...rule, value } )
							}
							help={ __(
								'Zahlen werden als Zahl verglichen (auch mit Komma), sonst als Text. Datumsfelder: JJJJMMTT.',
								'cf65-blocks'
							) }
						/>
					) }
				</>
			);
		case 'custom': {
			const custom = config.custom ?? [];
			if ( ! custom.length && ! rule.id ) {
				return (
					<p className="cf65-conditions__hint">
						{ __(
							'Keine eigenen Bedingungen registriert (Hook cf65_blocks/conditions/register).',
							'cf65-blocks'
						) }
					</p>
				);
			}
			const known = custom.some( ( item ) => item.value === rule.id );
			return (
				<SelectControl
					{ ...common }
					label={ __( 'Bedingung', 'cf65-blocks' ) }
					value={ rule.id }
					options={ [
						{ value: '', label: __( 'Wählen …', 'cf65-blocks' ) },
						...custom,
						...( rule.id && ! known
							? [
									{
										value: rule.id,
										label: sprintf(
											/* translators: %s: condition id */
											__(
												'%s (nicht registriert)',
												'cf65-blocks'
											),
											rule.id
										),
									},
								]
							: [] ),
					] }
					onChange={ ( id ) => onChange( { ...rule, id } ) }
				/>
			);
		}
		default:
			return null;
	}
}

/**
 * Eine Regel mit Typauswahl und Entfernen-Knopf.
 *
 * @param {Object}                 props
 * @param {Object}                 props.rule     Regel.
 * @param {number}                 props.index    Position.
 * @param {(next: Object) => void} props.onChange Neue Regel.
 * @param {() => void}             props.onRemove Entfernen.
 * @param {string}                 props.postType Post-Typ.
 * @return {Element} Regel.
 */
function Rule( { rule, index, onChange, onRemove, postType } ) {
	const known = isKnown( rule );
	return (
		<div className="cf65-conditions__rule">
			{ known ? (
				<SelectControl
					{ ...common }
					label={ sprintf(
						/* translators: %d: rule number */
						__( 'Regel %d', 'cf65-blocks' ),
						index + 1
					) }
					value={ rule.type }
					onChange={ ( type ) => onChange( createRule( type ) ) }
				>
					{ Object.entries( RULE_GROUPS ).map(
						( [ group, label ] ) => (
							<optgroup key={ group } label={ label }>
								{ RULE_TYPES.filter(
									( type ) => type.group === group
								).map( ( type ) => (
									<option
										key={ type.value }
										value={ type.value }
									>
										{ type.label }
									</option>
								) ) }
							</optgroup>
						)
					) }
				</SelectControl>
			) : (
				<Notice status="warning" isDismissible={ false }>
					{ sprintf(
						/* translators: %s: rule type */
						__(
							'Unbekannte Regel „%s“ (neuere Plugin-Version?). Solange sie besteht, wird der Block nie angezeigt.',
							'cf65-blocks'
						),
						rule.type
					) }
				</Notice>
			) }
			{ known && (
				<RuleFields
					rule={ rule }
					onChange={ onChange }
					postType={ postType }
				/>
			) }
			{ known && ! isComplete( rule ) && (
				<p className="cf65-conditions__hint cf65-conditions__hint--warning">
					{ __(
						'Unvollständig – wird beim Speichern entfernt.',
						'cf65-blocks'
					) }
				</p>
			) }
			<Button
				variant="link"
				isDestructive
				onClick={ onRemove }
				className="cf65-conditions__remove"
			>
				{ __( 'Regel entfernen', 'cf65-blocks' ) }
			</Button>
		</div>
	);
}

/**
 * Panel „Bedingte Anzeige“.
 *
 * @param {Object}                 props
 * @param {Object}                 props.attributes    Attribute.
 * @param {(next: Object) => void} props.setAttributes Setter.
 * @param {Object}                 [props.context]     Block-Kontext.
 * @return {Element} Panel.
 */
export default function ConditionsPanel( {
	attributes,
	setAttributes,
	context,
} ) {
	const conditions = readConditions( attributes[ ATTRIBUTE ] );
	const { rules } = conditions;
	const update = ( next ) =>
		setAttributes( {
			[ ATTRIBUTE ]: writeConditions( { ...conditions, ...next } ),
		} );
	const setRule = ( index, rule ) =>
		update( {
			rules: rules.map( ( current, i ) =>
				i === index ? rule : current
			),
		} );
	const sensitivity = cacheSensitivity( conditions );

	return (
		<PanelBody
			title={ __( 'Bedingte Anzeige', 'cf65-blocks' ) }
			initialOpen={ rules.length > 0 }
			className="cf65-conditions"
		>
			{ rules.length > 0 && (
				<>
					<SelectControl
						{ ...common }
						label={ __( 'Modus', 'cf65-blocks' ) }
						value={ conditions.mode }
						options={ [
							{
								value: 'show',
								label: __( 'Anzeigen, wenn …', 'cf65-blocks' ),
							},
							{
								value: 'hide',
								label: __(
									'Ausblenden, wenn …',
									'cf65-blocks'
								),
							},
						] }
						onChange={ ( mode ) => update( { mode } ) }
					/>
					{ rules.length > 1 && (
						<SelectControl
							{ ...common }
							label={ __( 'Verknüpfung', 'cf65-blocks' ) }
							value={ conditions.relation }
							options={ [
								{
									value: 'all',
									label: __(
										'alle Regeln zutreffen (UND)',
										'cf65-blocks'
									),
								},
								{
									value: 'any',
									label: __(
										'eine Regel zutrifft (ODER)',
										'cf65-blocks'
									),
								},
							] }
							onChange={ ( relation ) => update( { relation } ) }
						/>
					) }
					{ rules.map( ( rule, index ) => (
						<Rule
							key={ index }
							rule={ rule }
							index={ index }
							postType={ context?.postType }
							onChange={ ( next ) => setRule( index, next ) }
							onRemove={ () =>
								update( {
									rules: rules.filter(
										( _, i ) => i !== index
									),
								} )
							}
						/>
					) ) }
				</>
			) }
			{ rules.length < MAX_RULES && (
				<Button
					variant="secondary"
					onClick={ () =>
						update( { rules: [ ...rules, createRule( 'login' ) ] } )
					}
				>
					{ __( 'Regel hinzufügen', 'cf65-blocks' ) }
				</Button>
			) }
			{ ( sensitivity.user || sensitivity.time ) && (
				<Notice
					status="info"
					isDismissible={ false }
					className="cf65-conditions__notice"
				>
					{ sensitivity.user
						? __(
								'Das Ergebnis hängt vom Besucher ab. Ein Page-Cache darf diese Seite nicht für alle gleich ausliefern (z. B. angemeldete Benutzer vom Cache ausnehmen).',
								'cf65-blocks'
							)
						: __(
								'Das Ergebnis hängt von der Zeit ab. Ein Page-Cache zeigt Änderungen erst nach Ablauf an.',
								'cf65-blocks'
							) }
				</Notice>
			) }
			<p className="cf65-conditions__hint">
				{ __(
					'Wird nur auf der Website geprüft. Im Editor bleibt der Block sichtbar (gestrichelter Rahmen).',
					'cf65-blocks'
				) }
			</p>
		</PanelBody>
	);
}
