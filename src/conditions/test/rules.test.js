// @vitest-environment jsdom

import { afterEach, describe, expect, it } from 'vitest';

import { addAttribute, supportsConditions } from '../index';
import { parseId } from '../panel';
import {
	cacheSensitivity,
	createRule,
	hasConditions,
	isComplete,
	normalizeRule,
	readConditions,
	RULE_TYPES,
	writeConditions,
} from '../rules';

// Kanonische Form wie in tests/php/Unit/Conditions/RulesTest.php
// (valid_rules): gleiche Werte, gleiche Schlüsselreihenfolge.
const CANONICAL = [
	{ type: 'login', state: 'out' },
	{ type: 'role', roles: [ 'editor', 'shop_manager' ] },
	{ type: 'user', users: [ 3, 7 ] },
	{ type: 'date', from: '2026-12-01T08:00', to: '2026-12-24T18:00' },
	{ type: 'date', to: '2027-01-01T00:00' },
	{ type: 'weekday', days: [ 1, 5, 7 ] },
	{ type: 'time', from: '22:00', to: '06:00' },
	{ type: 'postType', postTypes: [ 'post', 'event' ] },
	{ type: 'postId', ids: [ 42 ] },
	{ type: 'term', taxonomy: 'category', terms: [ 1, 9 ] },
	{ type: 'author', authors: [ 2 ] },
	{
		type: 'template',
		templates: [ 'default', 'templates/full-width.php', 'page-no-title' ],
	},
	{
		type: 'field',
		field: { source: 'current-post', provider: 'acf', field: 'cf65_zahl' },
		operator: 'gt',
		value: '10',
	},
	{
		type: 'field',
		field: {
			source: 'current-post',
			provider: 'meta',
			field: 'cf65_untertitel',
		},
		operator: 'notEmpty',
	},
	{ type: 'custom', id: 'theme/mitglied' },
];

describe( 'normalizeRule', () => {
	it.each( CANONICAL )(
		'lässt gültige Regeln byte-identisch ($type)',
		( rule ) => {
			const result = normalizeRule( rule );
			expect( JSON.stringify( result ) ).toBe( JSON.stringify( rule ) );
			expect( isComplete( result ) ).toBe( true );
		}
	);

	it( 'bringt Schlüssel in die Reihenfolge des Servers', () => {
		expect(
			JSON.stringify(
				normalizeRule( {
					operator: 'eq',
					value: 5,
					field: {
						field: 'x',
						provider: 'acf',
						source: 'current-post',
					},
					type: 'field',
				} )
			)
		).toBe(
			JSON.stringify( {
				type: 'field',
				field: { source: 'current-post', provider: 'acf', field: 'x' },
				operator: 'eq',
				value: '5',
			} )
		);
	} );

	it( 'sortiert Wochentage und verwirft ungültige Einträge', () => {
		expect(
			normalizeRule( { type: 'weekday', days: [ 3, 1, 3, 9, '2' ] } )
		).toEqual( { type: 'weekday', days: [ 1, 3 ] } );
		expect(
			normalizeRule( {
				type: 'template',
				templates: [ '../../wp-config.php', 'ok.php' ],
			} )
		).toEqual( { type: 'template', templates: [ 'ok.php' ] } );
	} );

	it( 'entfernt den Wert bei Operatoren ohne Vergleich', () => {
		expect(
			normalizeRule( {
				type: 'field',
				field: { source: 'current-post', provider: 'acf', field: 'x' },
				operator: 'empty',
				value: 'weg',
			} )
		).not.toHaveProperty( 'value' );
	} );

	it( 'behält unbekannte Typen nur mit Typ', () => {
		expect( normalizeRule( { type: 'wooInCart', product: 1 } ) ).toEqual( {
			type: 'wooInCart',
		} );
	} );
} );

describe( 'createRule / isComplete', () => {
	it.each( RULE_TYPES.map( ( type ) => type.value ) )(
		'erzeugt eine kanonische Regel (%s)',
		( type ) => {
			const rule = createRule( type );
			expect( JSON.stringify( normalizeRule( rule ) ) ).toBe(
				JSON.stringify( rule )
			);
		}
	);

	it( 'erkennt unvollständige Regeln', () => {
		expect( isComplete( createRule( 'login' ) ) ).toBe( true );
		expect( isComplete( createRule( 'weekday' ) ) ).toBe( true );
		expect( isComplete( createRule( 'time' ) ) ).toBe( true );
		expect( isComplete( createRule( 'role' ) ) ).toBe( false );
		expect( isComplete( createRule( 'date' ) ) ).toBe( false );
		expect( isComplete( createRule( 'field' ) ) ).toBe( false );
		expect(
			isComplete( {
				type: 'date',
				from: '2026-12-24T00:00',
				to: '2026-12-01T00:00',
			} )
		).toBe( false );
		expect(
			isComplete( { type: 'time', from: '08:00', to: '08:00' } )
		).toBe( false );
	} );
} );

describe( 'read/writeConditions', () => {
	it( 'liefert Standardwerte und entfernt leere Bedingungen', () => {
		expect( readConditions( undefined ) ).toEqual( {
			mode: 'show',
			relation: 'all',
			rules: [],
		} );
		expect(
			writeConditions( { mode: 'hide', relation: 'any', rules: [] } )
		).toBeUndefined();
	} );

	it( 'schreibt in der Reihenfolge des Servers', () => {
		const attribute = writeConditions( {
			rules: [ { state: 'in', type: 'login' } ],
			relation: 'any',
			mode: 'hide',
		} );
		expect( JSON.stringify( attribute ) ).toBe(
			'{"mode":"hide","relation":"any","rules":[{"type":"login","state":"in"}]}'
		);
	} );

	it( 'erkennt Blöcke mit Bedingungen', () => {
		expect( hasConditions( {} ) ).toBe( false );
		expect(
			hasConditions( {
				cf65Conditions: { rules: [ createRule( 'login' ) ] },
			} )
		).toBe( true );
	} );

	it( 'meldet Abhängigkeit von Besucher und Zeit', () => {
		expect(
			cacheSensitivity( { rules: [ createRule( 'postType' ) ] } )
		).toEqual( { user: false, time: false } );
		expect(
			cacheSensitivity( {
				rules: [ createRule( 'role' ), createRule( 'weekday' ) ],
			} )
		).toEqual( { user: true, time: true } );
	} );
} );

describe( 'parseId', () => {
	it.each( [
		[ '12', 12 ],
		[ '#12', 12 ],
		[ ' 12', null ],
		[ '0', null ],
		[ 'abc', null ],
		[ '1e3', null ],
	] )( '%s → %s', ( text, expected ) => {
		expect( parseId( text ) ).toBe( expected );
	} );
} );

describe( 'addAttribute', () => {
	afterEach( () => {
		delete window.cf65BlocksConditions;
	} );

	it( 'ergänzt das Attribut für cf65- und Core-Blöcke', () => {
		const settings = { attributes: { level: { type: 'number' } } };
		expect( addAttribute( settings, 'core/heading' ).attributes ).toEqual( {
			level: { type: 'number' },
			cf65Conditions: { type: 'object' },
		} );
		expect( addAttribute( {}, 'cf65/text' ).attributes ).toEqual( {
			cf65Conditions: { type: 'object' },
		} );
	} );

	it( 'respektiert die Server-Einstellung für Core-Blöcke', () => {
		window.cf65BlocksConditions = { coreBlocks: false };
		expect( supportsConditions( 'core/paragraph' ) ).toBe( false );
		expect( supportsConditions( 'cf65/text' ) ).toBe( true );
		const settings = { attributes: {} };
		expect( addAttribute( settings, 'core/paragraph' ) ).toBe( settings );
	} );
} );
