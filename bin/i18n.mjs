#!/usr/bin/env node
/**
 * Übersetzungen aktualisieren (läuft mit WP-CLI in wp-env).
 *
 * 1. `languages/cf65-blocks.pot` aus PHP, block.json und den gebauten
 *    Skripten in `build/` (nicht aus `src/`: Die JSON-Dateien für die
 *    Editor-Skripte richten sich nach dem Pfad der ausgelieferten Datei).
 * 2. Alle `languages/*.po` an die neue Vorlage angleichen.
 * 3. Daraus `.mo`, `.l10n.php` und die JSON-Dateien der Skripte erzeugen.
 *
 * Aufruf: `npm run build`, dann `npm run i18n` (wp-env muss laufen).
 * Neue Texte danach in der .po-Datei übersetzen und `npm run i18n` erneut
 * ausführen.
 */
/* eslint-disable no-console -- CLI-Skript, Ausgabe auf der Konsole ist gewollt. */
import { spawnSync } from 'node:child_process';
import { readdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire( import.meta.url );
const WP_ENV = join(
	require.resolve( '@wordpress/env/package.json' ),
	'..',
	'bin',
	'wp-env'
);
const DIR = 'languages';
const POT = `${ DIR }/cf65-blocks.pot`;
const EXCLUDE = [
	'src',
	'tests',
	'dist',
	'artifacts',
	'bin',
	'docs',
	'patterns',
	'assets/vendor',
	'node_modules',
	'vendor',
].join( ',' );

/**
 * WP-CLI im Container `cli`, Arbeitsverzeichnis = Plugin.
 *
 * @param {string[]} args Argumente nach `wp`.
 */
function wp( args ) {
	const result = spawnSync(
		process.execPath,
		[
			WP_ENV,
			'run',
			'cli',
			'--env-cwd=wp-content/plugins/cf65-blocks',
			// Ohne `--` liest wp-env Schalter wie `--no-purge` selbst.
			'--',
			'wp',
			...args,
		],
		{ stdio: 'inherit', env: { ...process.env, MSYS_NO_PATHCONV: '1' } }
	);
	if ( result.status !== 0 ) {
		console.error(
			`[cf65-blocks] wp ${ args[ 0 ] } ${ args[ 1 ] } fehlgeschlagen.`
		);
		process.exit( result.status ?? 1 );
	}
}

wp( [
	'i18n',
	'make-pot',
	'.',
	POT,
	'--slug=cf65-blocks',
	'--domain=cf65-blocks',
	`--exclude=${ EXCLUDE }`,
	'--headers={"Report-Msgid-Bugs-To":"https://github.com/ChFluri/cf65-blocks/issues"}',
] );
wp( [ 'i18n', 'update-po', POT, DIR ] );
wp( [ 'i18n', 'make-mo', DIR ] );
wp( [ 'i18n', 'make-php', DIR ] );

// Alte JSON-Dateien entfernen (Skripte können wegfallen), dann neu erzeugen.
for ( const file of readdirSync( DIR ) ) {
	if ( file.endsWith( '.json' ) ) {
		rmSync( join( DIR, file ) );
	}
}
wp( [ 'i18n', 'make-json', DIR, '--pretty-print' ] );
