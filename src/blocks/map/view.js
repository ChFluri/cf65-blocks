/**
 * Frontend (Interactivity API, nur geladen, wenn eine Karte auf der Seite
 * ist).
 *
 * Kontext vom Server (MapRenderer): `{ lat, lng, zoom, scrollZoom, text,
 * loaded, loading, failed }`. Die Adressen von Leaflet kommen aus der
 * Konfiguration des Stores (`wp_interactivity_config`), nie aus dem Kontext:
 * Den kann eigenes Markup im Inhalt fälschen. Bis zum Klick auf „Karte
 * laden“ gibt es keine Verbindung zu OpenStreetMap; erst dann laden
 * Leaflet (aus dem Plugin) und die Kartenkacheln.
 */
// Script-Modul von WordPress (extern, nicht gebündelt; siehe view.asset.php).
// eslint-disable-next-line import/no-extraneous-dependencies
import {
	getConfig,
	getContext,
	getElement,
	store,
} from '@wordpress/interactivity';

const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION =
	'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

let leaflet = null;

/**
 * Leaflet (Skript und CSS aus dem Plugin) einmal pro Seite laden.
 *
 * @param {string} script Adresse von leaflet.js.
 * @param {string} style  Adresse von leaflet.css.
 * @return {Promise<Object>} Globales `L`.
 */
function loadLeaflet( script, style ) {
	if ( window.L ) {
		return Promise.resolve( window.L );
	}
	if ( typeof script !== 'string' || typeof style !== 'string' ) {
		return Promise.reject( new Error( 'config' ) );
	}
	if ( ! leaflet ) {
		leaflet = new Promise( ( resolve, reject ) => {
			const link = document.createElement( 'link' );
			link.rel = 'stylesheet';
			link.href = style;
			document.head.append( link );

			const element = document.createElement( 'script' );
			element.src = script;
			element.onload = () =>
				window.L ? resolve( window.L ) : reject( new Error( 'L' ) );
			element.onerror = reject;
			document.head.append( element );
		} ).catch( ( error ) => {
			leaflet = null;
			throw error;
		} );
	}
	return leaflet;
}

store( 'cf65/map', {
	actions: {
		*load() {
			const context = getContext();
			const root = getElement().ref.closest( '.cf65-map' );
			const canvas = root?.querySelector( ':scope > .cf65-map__canvas' );
			if ( ! canvas || context.loaded || context.loading ) {
				return;
			}
			context.loading = true;
			context.failed = false;
			let L;
			try {
				L = yield loadLeaflet(
					getConfig( 'cf65/map' ).script,
					getConfig( 'cf65/map' ).style
				);
			} catch {
				context.loading = false;
				context.failed = true;
				return;
			}

			// Sofort sichtbar machen: Leaflet misst die Fläche beim Start.
			canvas.hidden = false;
			const map = L.map( canvas, {
				scrollWheelZoom: !! context.scrollZoom,
				// Auf Touch-Geräten scrollt ein Finger die Seite, zwei bewegen die Karte.
				dragging: ! L.Browser.mobile,
			} ).setView( [ context.lat, context.lng ], context.zoom );
			L.tileLayer( TILES, {
				maxZoom: 19,
				attribution: ATTRIBUTION,
			} ).addTo( map );
			const marker = L.marker( [ context.lat, context.lng ], {
				alt: context.text,
			} ).addTo( map );
			if ( context.text ) {
				const popup = document.createElement( 'div' );
				popup.style.whiteSpace = 'pre-line';
				popup.textContent = context.text;
				marker.bindPopup( popup );
			}

			context.loading = false;
			context.loaded = true;
			canvas.focus();
		},
	},
} );
