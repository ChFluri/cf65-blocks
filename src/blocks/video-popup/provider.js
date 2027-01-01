/**
 * Erkennt YouTube- und Vimeo-Adressen und baut die Player-Adresse.
 *
 * Spiegelbild von includes/Blocks/VideoPopupRenderer::parse() – beide
 * müssen für jede Eingabe dasselbe Ergebnis liefern (gemeinsame Fälle:
 * tests/fixtures/video/urls.json). YouTube läuft immer über
 * youtube-nocookie.com, Vimeo mit `dnt=1` (UMSETZPLAN, externe Ressourcen).
 */

const MAX_LENGTH = 2048;
// Steuerzeichen, Leerzeichen, Anführungszeichen, spitze Klammern, Backslash.
const FORBIDDEN = /[\u0000- \u007f"'<>\\`]/;
const PARTS = /^https?:\/\/([^/?#]+)([^?#]*)(?:\?([^#]*))?(?:#.*)?$/i;

const YOUTUBE_HOSTS = [
	'youtube.com',
	'www.youtube.com',
	'm.youtube.com',
	'youtube-nocookie.com',
	'www.youtube-nocookie.com',
];
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_PATH = /^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})\/?$/;
const VIMEO_HOSTS = [ 'vimeo.com', 'www.vimeo.com' ];
const VIMEO_PATH =
	/^\/(?:channels\/[A-Za-z0-9_-]+\/|groups\/[A-Za-z0-9_-]+\/videos\/)?([0-9]{1,12})(?:\/([0-9a-f]{1,32}))?\/?$/;
const VIMEO_PLAYER_PATH = /^\/video\/([0-9]{1,12})\/?$/;
const VIMEO_HASH = /^[0-9a-f]{1,32}$/;
const SECONDS = /^[0-9]{1,6}$/;
const DURATION = /^(?:([0-9]{1,3})h)?(?:([0-9]{1,4})m)?(?:([0-9]{1,6})s)?$/;

/**
 * Wert eines Query-Parameters (erstes Vorkommen, roh).
 *
 * @param {string} query Query ohne `?`.
 * @param {string} name  Name.
 * @return {string|null} Wert oder null.
 */
function param( query, name ) {
	for ( const pair of query.split( '&' ) ) {
		const position = pair.indexOf( '=' );
		if ( position > 0 && pair.slice( 0, position ) === name ) {
			return pair.slice( position + 1 );
		}
	}
	return null;
}

/**
 * Startzeit in Sekunden aus `start` oder `t` (`90`, `1m30s`, `1h2m3s`).
 *
 * @param {string} query Query ohne `?`.
 * @return {number} Sekunden (0: keine).
 */
function startSeconds( query ) {
	const value = param( query, 'start' ) ?? param( query, 't' ) ?? '';
	if ( SECONDS.test( value ) ) {
		return Number( value );
	}
	const match = value !== '' ? DURATION.exec( value ) : null;
	if ( ! match ) {
		return 0;
	}
	const [ , hours = 0, minutes = 0, seconds = 0 ] = match;
	return Number( hours ) * 3600 + Number( minutes ) * 60 + Number( seconds );
}

/**
 * @param {unknown} url Adresse.
 * @return {{provider: 'youtube'|'vimeo', id: string, embed: string}|null} Video oder null.
 */
export function parseVideoUrl( url ) {
	if (
		typeof url !== 'string' ||
		url.length === 0 ||
		new TextEncoder().encode( url ).length > MAX_LENGTH ||
		FORBIDDEN.test( url )
	) {
		return null;
	}
	const parts = PARTS.exec( url );
	if ( ! parts ) {
		return null;
	}
	const host = parts[ 1 ].toLowerCase();
	const path = parts[ 2 ];
	const query = parts[ 3 ] ?? '';

	let id = null;
	if ( host === 'youtu.be' ) {
		id = /^\/([A-Za-z0-9_-]{11})\/?$/.exec( path )?.[ 1 ] ?? null;
	} else if ( YOUTUBE_HOSTS.includes( host ) ) {
		if ( /^\/watch\/?$/.test( path ) ) {
			const value = param( query, 'v' );
			id = value !== null && YOUTUBE_ID.test( value ) ? value : null;
		} else {
			id = YOUTUBE_PATH.exec( path )?.[ 1 ] ?? null;
		}
	}
	if ( id !== null ) {
		const start = startSeconds( query );
		return {
			provider: 'youtube',
			id,
			embed:
				`https://www.youtube-nocookie.com/embed/${ id }?autoplay=1&rel=0` +
				( start > 0 ? `&start=${ start }` : '' ),
		};
	}

	let match = null;
	if ( VIMEO_HOSTS.includes( host ) ) {
		match = VIMEO_PATH.exec( path );
	} else if ( host === 'player.vimeo.com' ) {
		match = VIMEO_PLAYER_PATH.exec( path );
	}
	if ( ! match ) {
		return null;
	}
	const queryHash = param( query, 'h' );
	const hash =
		match[ 2 ] ??
		( queryHash !== null && VIMEO_HASH.test( queryHash )
			? queryHash
			: null );
	return {
		provider: 'vimeo',
		id: match[ 1 ],
		embed:
			`https://player.vimeo.com/video/${ match[ 1 ] }?autoplay=1&dnt=1` +
			( hash ? `&h=${ hash }` : '' ),
	};
}

const VIDEO_FILE = /\/uploads\/[^?#]+\.(?:mp4|m4v|webm|ogv|mov)$/i;

/**
 * Ob die Adresse eine Videodatei der eigenen Website ist (auch ohne Nummer
 * der Mediathek, z. B. aus Stackable). Nur für die Anzeige im Editor;
 * massgebend ist VideoPopupRenderer::uploaded_video().
 *
 * @param {unknown} url  Adresse.
 * @param {string}  base Adresse der Website.
 * @return {boolean} true für eine Datei aus `uploads`.
 */
export function isUploadedVideo( url, base ) {
	if (
		typeof url !== 'string' ||
		FORBIDDEN.test( url ) ||
		! PARTS.test( url )
	) {
		return false;
	}
	try {
		const { host, pathname } = new URL( url );
		return host === new URL( base ).host && VIDEO_FILE.test( pathname );
	} catch {
		return false;
	}
}
