/**
 * Prüft die Player-Adresse vor dem Einsetzen (view.js).
 *
 * Der Kontext stammt zwar vom Server (VideoPopupRenderer::player()), lässt
 * sich aber mit eigenem Markup im Inhalt fälschen: kses lässt `data-wp-*`
 * auch für Rollen ohne `unfiltered_html` durch. Ein iframe mit
 * `javascript:`-Adresse würde Code im Ursprung der Website ausführen.
 */

/** Erlaubte Player im iframe: Host → Pfadanfang. */
const IFRAME_PLAYERS = {
	'www.youtube-nocookie.com': '/embed/',
	'player.vimeo.com': '/video/',
};

/**
 * @param {unknown} kind `iframe` oder `video`.
 * @param {unknown} src  Adresse.
 * @param {string}  base Basis für relative Adressen (location.href).
 * @return {string|null} Geprüfte Adresse oder null.
 */
export function playerUrl( kind, src, base ) {
	if ( typeof src !== 'string' || src === '' ) {
		return null;
	}
	let url;
	try {
		url = new URL( src, base );
	} catch {
		return null;
	}
	if ( url.username || url.password ) {
		return null;
	}
	if ( kind === 'iframe' ) {
		const path = IFRAME_PLAYERS[ url.hostname ];
		return url.protocol === 'https:' &&
			url.port === '' &&
			path &&
			url.pathname.startsWith( path )
			? url.href
			: null;
	}
	if ( kind === 'video' ) {
		return url.protocol === 'https:' || url.protocol === 'http:'
			? url.href
			: null;
	}
	return null;
}
