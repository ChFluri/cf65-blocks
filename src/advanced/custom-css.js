/**
 * Eigenes CSS pro Block (UMSETZPLAN Kap. 4.4, E16) – Spiegel von
 * includes/Advanced/CustomCss.php für die Live-Vorschau. Beide müssen
 * byte-identisches CSS erzeugen (tests/fixtures/advanced/custom-css.json).
 *
 * Zusätzlich meldet `convertCss()`, welche Teile ignoriert wurden.
 */
import { sanitizeUniqueId } from '../security/sanitize';

export const ATTRIBUTE = 'customCss';

/** Maximale Länge in Bytes (UTF-8). */
export const MAX_BYTES = 20000;

/** Markiert ausgelagerte Zeichenketten; in der Eingabe verboten. */
const MARK = String.fromCharCode( 1 );

const CONTROL = /[\x00-\x08\x0b\x0e-\x1f\x7f]/;
const COMMENT_OR_STRING =
	/\/\*[^]*?(?:\*\/|$)|"[^"\\\n]*(?:\\[^\n][^"\\\n]*)*"|'[^'\\\n]*(?:\\[^\n][^'\\\n]*)*'/g;
const SELECTOR = /^[A-Za-z0-9 _.#:[\]()=^$*+>~,\x01-]+$/;
const MEDIA = /^@media[ (][A-Za-z0-9 ():,./=>%+-]*$/i;
const PROPERTY = /^(?:--[A-Za-z0-9_-]+|-?[A-Za-z][A-Za-z-]*)$/;
const VALUE = /^[A-Za-z0-9 _.,#%()+*/![\]\x01-]+$/;
const URL_PATH = /^(?!\/\/)[A-Za-z0-9_./?=&%#~+@,-]+$/;
const URL_FUNCTION =
	/(?<![A-Za-z0-9_-])url\( ?(\x01[0-9]+\x01|[A-Za-z0-9_./?=&%#~+@,-]+) ?\)/gi;
const BLOCKED_FUNCTION =
	/(?<![A-Za-z0-9_])(?:url|src|image|image-set|-webkit-image-set|expression|paint|element) ?\(/i;
const BLOCKED_PROPERTY = /^(?:behavior|-ms-behavior|-moz-binding)$/i;
const REFERENCE = /\x01([0-9]+)\x01/g;
const EXTENDS_CLASS = /^[A-Za-z0-9_*\x01-]/;

// Nur diese drei Zeichen: `trim()` und `\s` kennen in JS mehr als in PHP.
const collapse = ( text ) =>
	text.replace( /[ \t\n]+/g, ' ' ).replace( /^ | $/g, '' );

/**
 * @param {string} text Text.
 * @return {boolean} Runde und eckige Klammern paarweise.
 */
function balanced( text ) {
	const stack = [];
	for ( const char of text ) {
		if ( char === '(' || char === '[' ) {
			stack.push( char === '(' ? ')' : ']' );
		} else if ( ( char === ')' || char === ']' ) && stack.pop() !== char ) {
			return false;
		}
	}
	return stack.length === 0;
}

/**
 * @param {string} text Text.
 * @param {number} open Position von `{`.
 * @return {number} Position der schliessenden Klammer oder -1.
 */
function closing( text, open ) {
	let depth = 0;
	for ( let i = open; i < text.length; i++ ) {
		if ( text[ i ] === '{' ) {
			depth++;
		} else if ( text[ i ] === '}' && --depth === 0 ) {
			return i;
		}
	}
	return -1;
}

/**
 * Trennt an Kommas ausserhalb von Klammern.
 *
 * @param {string} text Selektorliste.
 * @return {string[]} Selektoren.
 */
function splitSelectors( text ) {
	const parts = [ '' ];
	let depth = 0;
	for ( const char of text ) {
		if ( char === '(' || char === '[' ) {
			depth++;
		} else if ( char === ')' || char === ']' ) {
			depth--;
		}
		if ( char === ',' && depth === 0 ) {
			parts.push( '' );
		} else {
			parts[ parts.length - 1 ] += char;
		}
	}
	return parts.map( collapse );
}

/**
 * @param {string} rest Selektor nach `&`.
 * @return {boolean} Erster Kombinator führt zu einem Geschwister des Blocks.
 */
function leavesBlock( rest ) {
	let depth = 0;
	for ( let i = 0; i < rest.length; i++ ) {
		const char = rest[ i ];
		if ( char === '(' || char === '[' ) {
			depth++;
		} else if ( char === ')' || char === ']' ) {
			depth--;
		} else if ( depth === 0 && ' >+~'.includes( char ) ) {
			return /^[ >]*[+~]/.test( rest.slice( i ) );
		}
	}
	return false;
}

/**
 * Wandelt einen Text um, dessen Länge und Zeichen schon geprüft sind.
 *
 * @param {string} scope Selektor des Blocks.
 * @param {string} css   Eingabe.
 * @return {{css: string, ignored: string[]}} CSS und ignorierte Teile.
 */
function convert( scope, css ) {
	const strings = [];
	const ignored = [];

	const restore = ( text ) =>
		text.replace( REFERENCE, ( all, index ) => strings[ index ] ?? '' );
	const ignore = ( text ) => {
		const clean = collapse( restore( text ) );
		if ( clean ) {
			ignored.push( clean );
		}
	};
	const safeStrings = ( text ) => ! restore( text ).includes( '<' );

	const isLocal = ( target ) =>
		URL_PATH.test(
			target.startsWith( MARK )
				? strings[ target.slice( 1, -1 ) ].slice( 1, -1 )
				: target
		);

	const scopeSelector = ( selector ) => {
		const own = selector.startsWith( '&' );
		const rest = own ? selector.slice( 1 ) : selector;
		if ( rest === '' ) {
			return own ? scope : null;
		}
		if (
			! SELECTOR.test( rest ) ||
			! balanced( rest ) ||
			! safeStrings( rest )
		) {
			return null;
		}
		if ( ! own ) {
			return /^[+~]/.test( rest ) ? null : `${ scope } ${ rest }`;
		}
		return EXTENDS_CLASS.test( rest ) || leavesBlock( rest )
			? null
			: scope + rest;
	};

	const declaration = ( text ) => {
		const colon = text.indexOf( ':' );
		if ( colon < 0 ) {
			return null;
		}
		const property = collapse( text.slice( 0, colon ) );
		if (
			! PROPERTY.test( property ) ||
			BLOCKED_PROPERTY.test( property )
		) {
			return null;
		}
		const value = collapse( text.slice( colon + 1 ) );
		const rest = value.replace( URL_FUNCTION, ( all, target ) =>
			isLocal( target ) ? 'none' : all
		);
		if (
			! VALUE.test( rest ) ||
			BLOCKED_FUNCTION.test( rest ) ||
			! balanced( rest ) ||
			! safeStrings( value )
		) {
			return null;
		}
		return `${ property }:${ value }`;
	};

	const rule = ( prelude, body, media ) => {
		if ( prelude.startsWith( '@' ) ) {
			if ( ! media || ! MEDIA.test( prelude ) || ! balanced( prelude ) ) {
				ignore( prelude );
				return '';
			}
			const inner = rules( body, false );
			return inner === '' ? '' : `${ prelude }{${ inner }}`;
		}
		const selectors = splitSelectors( prelude ).map( scopeSelector );
		if ( body.includes( '{' ) || selectors.includes( null ) ) {
			ignore( prelude || '{' );
			return '';
		}
		const declarations = [];
		for ( const part of body.split( ';' ) ) {
			const clean = declaration( collapse( part ) );
			if ( clean === null ) {
				ignore( part );
			} else {
				declarations.push( clean );
			}
		}
		return declarations.length
			? `${ selectors.join( ',' ) }{${ declarations.join( ';' ) }}`
			: '';
	};

	function rules( text, media ) {
		let out = '';
		let offset = 0;
		while ( offset < text.length ) {
			const found = text.slice( offset ).search( /[{};]/ );
			if ( found < 0 ) {
				ignore( text.slice( offset ) );
				break;
			}
			const position = offset + found;
			if ( text[ position ] !== '{' ) {
				ignore( text.slice( offset, position + 1 ) );
				offset = position + 1;
				continue;
			}
			const end = closing( text, position );
			if ( end < 0 ) {
				ignore( text.slice( offset ) );
				break;
			}
			out += rule(
				collapse( text.slice( offset, position ) ),
				text.slice( position + 1, end ),
				media
			);
			offset = end + 1;
		}
		return out;
	}

	const text = css
		.replace( /\r\n|\r|\f/g, '\n' )
		.replace( COMMENT_OR_STRING, ( match ) => {
			if ( match.startsWith( '/' ) ) {
				return ' ';
			}
			strings.push( match );
			return `${ MARK }${ strings.length - 1 }${ MARK }`;
		} );
	return { css: restore( rules( text, true ) ), ignored };
}

/**
 * Geprüftes, auf den Block begrenztes CSS und die ignorierten Teile.
 *
 * @param {unknown} uniqueId Block-ID.
 * @param {unknown} css      Eingabe.
 * @return {{css: string, ignored: string[], invalid: boolean}} Ergebnis;
 * `invalid`: ganze Eingabe unzulässig (zu lang, Steuerzeichen).
 */
export function convertCss( uniqueId, css ) {
	const id = sanitizeUniqueId( uniqueId );
	return id
		? convertScopedCss( `.cf65-${ id }`, css )
		: { css: '', ignored: [], invalid: false };
}

/**
 * Wie `convertCss()`, begrenzt auf einen festen Selektor (z. B. die Klasse
 * eines Blocktyps). Spiegel von `CustomCss::scope_to()`.
 *
 * @param {string}  scope Selektor (nie aus der Eingabe).
 * @param {unknown} css   Eingabe.
 * @return {{css: string, ignored: string[], invalid: boolean}} Ergebnis.
 */
export function convertScopedCss( scope, css ) {
	if ( typeof css !== 'string' || css === '' ) {
		return { css: '', ignored: [], invalid: false };
	}
	if (
		new globalThis.TextEncoder().encode( css ).length > MAX_BYTES ||
		CONTROL.test( css )
	) {
		return { css: '', ignored: [], invalid: true };
	}
	return { ...convert( scope, css ), invalid: false };
}

/**
 * Hängt eine leere Regel an.
 *
 * @param {unknown} css      Bisheriger Text.
 * @param {string}  selector Selektor.
 * @return {{css: string, caret: number}} Neuer Text und Schreibposition.
 */
export function appendRule( css, selector ) {
	const before = typeof css === 'string' ? css.trimEnd() : '';
	const start = `${ before ? `${ before }\n\n` : '' }${ selector } {\n\t`;
	return { css: `${ start }\n}\n`, caret: start.length };
}

/**
 * Selektorliste eines Blocks (block.json `supports.cf65.selectors`).
 *
 * @param {Object} blockType Blocktyp.
 * @return {Array<{label: string, selector: string}>} Ohne den Block selbst.
 */
export function blockSelectors( blockType ) {
	return Object.entries( blockType?.supports?.cf65?.selectors ?? {} ).map(
		( [ label, selector ] ) => ( { label, selector } )
	);
}
