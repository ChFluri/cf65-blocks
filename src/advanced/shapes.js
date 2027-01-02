/**
 * Formen-Bibliothek – Spiegel von includes/Advanced/Shapes.php.
 *
 * - Divider-/Trenner-Formen: includes/Blocks/shapes.json (viewBox 0 0 1000 100)
 * - Blob-Formen: includes/Advanced/blobs.json (viewBox 0 0 200 200)
 */
import { __, sprintf } from '@wordpress/i18n';

import blobs from '../../includes/Advanced/blobs.json';
import shapes from '../../includes/Blocks/shapes.json';

const PATH = /^[MLHVCSQTAZmlhvcsqtaz0-9 .,-]+$/;

/**
 * @param {Object} data JSON.
 * @return {Object<string,string>} Name → Pfad (ohne `$comment`, nur gültige Pfade).
 */
const clean = ( data ) =>
	Object.fromEntries(
		Object.entries( data ).filter(
			( [ name, path ] ) =>
				! name.startsWith( '$' ) &&
				typeof path === 'string' &&
				PATH.test( path )
		)
	);

/** Divider-/Trenner-Formen. */
export const DIVIDER_SHAPES = clean( shapes );

/** Blob-Formen. */
export const BLOBS = clean( blobs );

const LABELS = {
	wave: __( 'Welle', 'cf65-blocks' ),
	curve: __( 'Kurve', 'cf65-blocks' ),
	slant: __( 'Schräge', 'cf65-blocks' ),
	triangle: __( 'Dreieck', 'cf65-blocks' ),
	waves: __( 'Wellen', 'cf65-blocks' ),
	mountains: __( 'Berge', 'cf65-blocks' ),
	zigzag: __( 'Zickzack', 'cf65-blocks' ),
	arrow: __( 'Pfeil', 'cf65-blocks' ),
	clouds: __( 'Wolken', 'cf65-blocks' ),
	swoosh: __( 'Schwung', 'cf65-blocks' ),
	book: __( 'Buch', 'cf65-blocks' ),
	pyramids: __( 'Pyramiden', 'cf65-blocks' ),
	valley: __( 'Mulde', 'cf65-blocks' ),
	notch: __( 'Kerbe', 'cf65-blocks' ),
	straight: __( 'Gerade', 'cf65-blocks' ),
};

/** Auswahl der Divider-Formen. */
export const DIVIDER_OPTIONS = Object.keys( DIVIDER_SHAPES ).map(
	( value ) => ( { value, label: LABELS[ value ] ?? value } )
);

/** Auswahl der Blob-Formen. */
export const BLOB_OPTIONS = Object.keys( BLOBS ).map( ( value, index ) => ( {
	value,
	/* translators: %d: Nummer der Form. */
	label: sprintf( __( 'Blob %d', 'cf65-blocks' ), index + 1 ),
} ) );

/**
 * @param {unknown} value Blob-Name.
 * @return {string|null} Gültiger Name oder null.
 */
export function blobName( value ) {
	return typeof value === 'string' &&
		Object.prototype.hasOwnProperty.call( BLOBS, value )
		? value
		: null;
}

/**
 * CSS-Wert `url("data:…")` einer Blob-Form als Maske.
 *
 * @param {unknown} value Blob-Name.
 * @return {string|null} CSS-Wert oder null.
 */
export function blobUrl( value ) {
	const name = blobName( value );
	if ( ! name ) {
		return null;
	}
	return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Cpath d='${ BLOBS[ name ] }'/%3E%3C/svg%3E")`;
}
