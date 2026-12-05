import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { parseVideoUrl } from '../provider';

const CASES = JSON.parse(
	readFileSync(
		join( __dirname, '../../../../tests/fixtures/video/urls.json' ),
		'utf8'
	)
);

describe( 'parseVideoUrl (gemeinsame Fälle mit PHP)', () => {
	it.each( CASES.map( ( entry ) => [ entry.url, entry ] ) )(
		'%s',
		( url, { provider, embed } ) => {
			const result = parseVideoUrl( url );
			expect( result?.provider ?? null ).toBe( provider );
			expect( result?.embed ?? null ).toBe( embed );
		}
	);

	it( 'lehnt Nicht-Strings und überlange Adressen ab', () => {
		expect( parseVideoUrl( null ) ).toBeNull();
		expect(
			parseVideoUrl(
				`https://youtu.be/dQw4w9WgXcQ?x=${ 'a'.repeat( 2048 ) }`
			)
		).toBeNull();
	} );
} );
