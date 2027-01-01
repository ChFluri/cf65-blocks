import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { isUploadedVideo, parseVideoUrl } from '../provider';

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

describe( 'isUploadedVideo', () => {
	const base = 'https://example.org/wp-admin/post.php';

	it( 'erkennt Videodateien der eigenen Website', () => {
		expect(
			isUploadedVideo(
				'http://example.org/wp-content/uploads/2024/05/film.mp4',
				base
			)
		).toBe( true );
	} );

	it.each( [
		undefined,
		'',
		'https://fremd.example/wp-content/uploads/film.mp4',
		'https://example.org/wp-content/uploads/film.html?x=.mp4',
		'https://example.org/film.mp4',
		'https://[/uploads/film.mp4',
	] )( 'lehnt %s ab', ( url ) =>
		expect( isUploadedVideo( url, base ) ).toBe( false )
	);
} );
