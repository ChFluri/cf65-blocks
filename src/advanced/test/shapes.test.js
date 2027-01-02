import { describe, expect, it } from 'vitest';

import {
	BLOBS,
	BLOB_OPTIONS,
	DIVIDER_OPTIONS,
	blobName,
	blobUrl,
} from '../shapes';

describe( 'Formen-Bibliothek', () => {
	it( 'enthält fünfzehn Divider- und zwölf Blob-Formen', () => {
		expect( DIVIDER_OPTIONS ).toHaveLength( 15 );
		expect( BLOB_OPTIONS ).toHaveLength( 12 );
		expect( DIVIDER_OPTIONS[ 0 ] ).toEqual( {
			value: 'wave',
			label: 'Welle',
		} );
	} );

	it( 'prüft Blob-Namen', () => {
		expect( blobName( 'blob-01' ) ).toBe( 'blob-01' );
		expect( blobName( 'blob-99' ) ).toBeNull();
		expect( blobName( '__proto__' ) ).toBeNull();
		expect( blobUrl( 'nope' ) ).toBeNull();
	} );

	it( 'baut die Masken-URL wie PHP', () => {
		expect( blobUrl( 'blob-01' ) ).toBe(
			`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Cpath d='${ BLOBS[ 'blob-01' ] }'/%3E%3C/svg%3E")`
		);
	} );
} );
