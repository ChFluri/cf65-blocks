/**
 * Bedingungen eines Blocks (UMSETZPLAN Kap. 4.6) – Spiegel von
 * includes/Conditions/Rules.php.
 *
 * Attribut `cf65Conditions`: `{ mode, relation, rules: [ { type, … } ] }`.
 * Die Schlüssel werden in derselben Reihenfolge erzeugt wie in PHP, damit
 * der AttributeGuard gültigen Inhalt beim Speichern nicht umschreibt.
 *
 * Unvollständige Regeln (z. B. Rolle ohne Auswahl) bleiben im Editor
 * erhalten, damit man sie fertig ausfüllen kann; der Server entfernt sie
 * beim Speichern.
 */
import { __ } from '@wordpress/i18n';

import { normalizeBinding } from '../dynamic/binding';

export const ATTRIBUTE = 'cf65Conditions';

export const MAX_RULES = 20;
export const MAX_ITEMS = 100;

/** Regeltypen, gruppiert für die Auswahl. */
export const RULE_TYPES = [
	{
		value: 'login',
		label: __( 'Login-Status', 'cf65-blocks' ),
		group: 'user',
	},
	{
		value: 'role',
		label: __( 'Benutzerrolle', 'cf65-blocks' ),
		group: 'user',
	},
	{
		value: 'user',
		label: __( 'Bestimmter Benutzer', 'cf65-blocks' ),
		group: 'user',
	},
	{ value: 'date', label: __( 'Zeitraum', 'cf65-blocks' ), group: 'time' },
	{
		value: 'weekday',
		label: __( 'Wochentage', 'cf65-blocks' ),
		group: 'time',
	},
	{
		value: 'time',
		label: __( 'Uhrzeit (täglich)', 'cf65-blocks' ),
		group: 'time',
	},
	{
		value: 'postType',
		label: __( 'Post-Typ', 'cf65-blocks' ),
		group: 'post',
	},
	{
		value: 'postId',
		label: __( 'Beitrags-ID', 'cf65-blocks' ),
		group: 'post',
	},
	{
		value: 'term',
		label: __( 'Kategorie / Schlagwort', 'cf65-blocks' ),
		group: 'post',
	},
	{ value: 'author', label: __( 'Autor', 'cf65-blocks' ), group: 'post' },
	{
		value: 'template',
		label: __( 'Seitentemplate', 'cf65-blocks' ),
		group: 'post',
	},
	{
		value: 'field',
		label: __( 'Feldwert (ACF, Pods, Post-Meta)', 'cf65-blocks' ),
		group: 'field',
	},
	{
		value: 'custom',
		label: __( 'Eigene Bedingung (Code)', 'cf65-blocks' ),
		group: 'field',
	},
];

export const RULE_GROUPS = {
	user: __( 'Benutzer', 'cf65-blocks' ),
	time: __( 'Datum und Zeit', 'cf65-blocks' ),
	post: __( 'Beitrag', 'cf65-blocks' ),
	field: __( 'Felder und Code', 'cf65-blocks' ),
};

/** Operatoren des Feldvergleichs. */
export const OPERATORS = [
	{ value: 'notEmpty', label: __( 'ist nicht leer', 'cf65-blocks' ) },
	{ value: 'empty', label: __( 'ist leer', 'cf65-blocks' ) },
	{ value: 'eq', label: __( 'ist gleich', 'cf65-blocks' ) },
	{ value: 'neq', label: __( 'ist nicht gleich', 'cf65-blocks' ) },
	{ value: 'contains', label: __( 'enthält', 'cf65-blocks' ) },
	{ value: 'gt', label: __( 'ist grösser als', 'cf65-blocks' ) },
	{ value: 'lt', label: __( 'ist kleiner als', 'cf65-blocks' ) },
	{ value: 'true', label: __( 'ist wahr', 'cf65-blocks' ) },
	{ value: 'false', label: __( 'ist falsch', 'cf65-blocks' ) },
];

export const OPERATORS_WITH_VALUE = [ 'eq', 'neq', 'contains', 'gt', 'lt' ];

const KNOWN = RULE_TYPES.map( ( type ) => type.value );

/** Regeltypen, deren Ergebnis vom Besucher abhängt (Page-Cache!). */
const USER_TYPES = [ 'login', 'role', 'user', 'custom' ];

/** Regeltypen, deren Ergebnis von der Uhrzeit abhängt (Page-Cache!). */
const TIME_TYPES = [ 'date', 'weekday', 'time' ];

const SLUG = /^[a-z0-9_-]{1,64}$/;
const TEMPLATE = /^[A-Za-z0-9_][A-Za-z0-9_./-]{0,99}$/;
const CUSTOM = /^[a-z][a-z0-9_/-]{0,63}$/;
const DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * @param {unknown} value Wert.
 * @return {boolean} Ob ein JSON-Objekt (kein Array).
 */
const isObject = ( value ) =>
	!! value && typeof value === 'object' && ! Array.isArray( value );

/**
 * @param {unknown} value Rohwert.
 * @param {RegExp}  regex Muster.
 * @return {string[]} Eindeutige gültige Strings.
 */
function strings( value, regex ) {
	const list = Array.isArray( value ) ? value.slice( 0, MAX_ITEMS ) : [];
	return [
		...new Set(
			list.filter(
				( item ) =>
					typeof item === 'string' &&
					regex.test( item ) &&
					! item.includes( '..' )
			)
		),
	];
}

/**
 * @param {unknown} value Rohwert.
 * @return {number[]} Eindeutige positive Ganzzahlen.
 */
function ids( value ) {
	const list = Array.isArray( value ) ? value.slice( 0, MAX_ITEMS ) : [];
	return [
		...new Set(
			list.filter( ( item ) => Number.isInteger( item ) && item > 0 )
		),
	];
}

/**
 * Neue Regel mit Standardwerten.
 *
 * @param {string} type Regeltyp.
 * @return {Object} Regel.
 */
export function createRule( type ) {
	switch ( type ) {
		case 'login':
			return { type, state: 'in' };
		case 'role':
			return { type, roles: [] };
		case 'user':
			return { type, users: [] };
		case 'date':
			return { type };
		case 'weekday':
			return { type, days: [ 1, 2, 3, 4, 5 ] };
		case 'time':
			return { type, from: '08:00', to: '17:00' };
		case 'postType':
			return { type, postTypes: [] };
		case 'postId':
			return { type, ids: [] };
		case 'term':
			return { type, taxonomy: 'category', terms: [] };
		case 'author':
			return { type, authors: [] };
		case 'template':
			return { type, templates: [] };
		case 'field':
			return { type, field: undefined, operator: 'notEmpty' };
		case 'custom':
			return { type, id: '' };
		default:
			return { type };
	}
}

/**
 * Regel in kanonischer Form (Schlüsselreihenfolge wie PHP). Unvollständige
 * Werte bleiben erhalten (Bearbeitung), ungültige Einträge fallen weg.
 *
 * @param {Object} rule Regel.
 * @return {Object} Regel.
 */
export function normalizeRule( rule ) {
	const raw = isObject( rule ) ? rule : {};
	const { type } = raw;
	switch ( type ) {
		case 'login':
			return { type, state: raw.state === 'out' ? 'out' : 'in' };
		case 'role':
			return { type, roles: strings( raw.roles, SLUG ) };
		case 'user':
			return { type, users: ids( raw.users ) };
		case 'date': {
			const next = { type };
			if ( typeof raw.from === 'string' && raw.from ) {
				next.from = raw.from;
			}
			if ( typeof raw.to === 'string' && raw.to ) {
				next.to = raw.to;
			}
			return next;
		}
		case 'weekday':
			return {
				type,
				days: ids( raw.days )
					.filter( ( day ) => day <= 7 )
					.sort( ( a, b ) => a - b ),
			};
		case 'time':
			return {
				type,
				from: typeof raw.from === 'string' ? raw.from : '',
				to: typeof raw.to === 'string' ? raw.to : '',
			};
		case 'postType':
			return { type, postTypes: strings( raw.postTypes, SLUG ) };
		case 'postId':
			return { type, ids: ids( raw.ids ) };
		case 'term':
			return {
				type,
				taxonomy: typeof raw.taxonomy === 'string' ? raw.taxonomy : '',
				terms: ids( raw.terms ),
			};
		case 'author':
			return { type, authors: ids( raw.authors ) };
		case 'template':
			return { type, templates: strings( raw.templates, TEMPLATE ) };
		case 'field': {
			const operator = OPERATORS.some(
				( op ) => op.value === raw.operator
			)
				? raw.operator
				: 'notEmpty';
			const next = {
				type,
				field: normalizeBinding( raw.field ) ?? undefined,
				operator,
			};
			if ( OPERATORS_WITH_VALUE.includes( operator ) ) {
				next.value =
					typeof raw.value === 'string' ||
					typeof raw.value === 'number'
						? String( raw.value )
						: '';
			}
			return next;
		}
		case 'custom':
			return { type, id: typeof raw.id === 'string' ? raw.id : '' };
		default:
			return { type: typeof type === 'string' ? type : '' };
	}
}

/**
 * Ob eine Regel vollständig ist (der Server behält sie beim Speichern).
 *
 * @param {Object} rule Regel (kanonisch).
 * @return {boolean} Vollständig.
 */
export function isComplete( rule ) {
	switch ( rule?.type ) {
		case 'login':
			return true;
		case 'role':
			return rule.roles.length > 0;
		case 'user':
			return rule.users.length > 0;
		case 'date':
			return (
				( DATE.test( rule.from ?? '' ) ||
					DATE.test( rule.to ?? '' ) ) &&
				( ! rule.from || DATE.test( rule.from ) ) &&
				( ! rule.to || DATE.test( rule.to ) ) &&
				! ( rule.from && rule.to && rule.from >= rule.to )
			);
		case 'weekday':
			return rule.days.length > 0;
		case 'time':
			return (
				TIME.test( rule.from ) &&
				TIME.test( rule.to ) &&
				rule.from !== rule.to
			);
		case 'postType':
			return rule.postTypes.length > 0;
		case 'postId':
			return rule.ids.length > 0;
		case 'term':
			return SLUG.test( rule.taxonomy ) && rule.terms.length > 0;
		case 'author':
			return rule.authors.length > 0;
		case 'template':
			return rule.templates.length > 0;
		case 'field':
			return !! rule.field;
		case 'custom':
			return CUSTOM.test( rule.id );
		default:
			return false;
	}
}

/**
 * Ob ein Regeltyp bekannt ist.
 *
 * @param {Object} rule Regel.
 * @return {boolean} Bekannt.
 */
export function isKnown( rule ) {
	return KNOWN.includes( rule?.type );
}

/**
 * Bedingungen aus dem Attribut (immer vollständige Struktur).
 *
 * @param {unknown} value Attribut `cf65Conditions`.
 * @return {{mode: string, relation: string, rules: Object[]}} Bedingungen.
 */
export function readConditions( value ) {
	const raw = isObject( value ) ? value : {};
	return {
		mode: raw.mode === 'hide' ? 'hide' : 'show',
		relation: raw.relation === 'any' ? 'any' : 'all',
		rules: Array.isArray( raw.rules )
			? raw.rules.slice( 0, MAX_RULES ).map( normalizeRule )
			: [],
	};
}

/**
 * Wert für das Attribut (undefined ohne Regeln).
 *
 * @param {{mode: string, relation: string, rules: Object[]}} conditions Bedingungen.
 * @return {Object|undefined} Attribut.
 */
export function writeConditions( conditions ) {
	const rules = conditions.rules.slice( 0, MAX_RULES ).map( normalizeRule );
	if ( ! rules.length ) {
		return undefined;
	}
	return {
		mode: conditions.mode === 'hide' ? 'hide' : 'show',
		relation: conditions.relation === 'any' ? 'any' : 'all',
		rules,
	};
}

/**
 * Ob ein Block Bedingungen hat.
 *
 * @param {Object} attributes Attribute.
 * @return {boolean} Hat Regeln.
 */
export function hasConditions( attributes ) {
	return readConditions( attributes?.[ ATTRIBUTE ] ).rules.length > 0;
}

/**
 * Wovon das Ergebnis abhängt (für den Hinweis zum Page-Caching).
 *
 * @param {{rules: Object[]}} conditions Bedingungen.
 * @return {{user: boolean, time: boolean}} Abhängigkeiten.
 */
export function cacheSensitivity( conditions ) {
	return {
		user: conditions.rules.some( ( rule ) =>
			USER_TYPES.includes( rule.type )
		),
		time: conditions.rules.some( ( rule ) =>
			TIME_TYPES.includes( rule.type )
		),
	};
}
