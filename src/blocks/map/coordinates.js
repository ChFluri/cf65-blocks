/**
 * Koordinaten und OpenStreetMap-Adressen für den Karten-Block.
 * Spiegel der Prüfung in includes/Blocks/MapRenderer::position().
 */

/**
 * @param {unknown} value Breitengrad.
 * @return {number|null} Wert in −90…90 oder null.
 */
export function validLat( value ) {
	return typeof value === 'number' &&
		Number.isFinite( value ) &&
		Math.abs( value ) <= 90
		? value
		: null;
}

/**
 * @param {unknown} value Längengrad.
 * @return {number|null} Wert in −180…180 oder null.
 */
export function validLng( value ) {
	return typeof value === 'number' &&
		Number.isFinite( value ) &&
		Math.abs( value ) <= 180
		? value
		: null;
}

/**
 * @param {unknown} value Zoomstufe.
 * @return {number} Ganzzahl 1–19 (Standard 15).
 */
export function validZoom( value ) {
	return Number.isInteger( value ) && value >= 1 && value <= 19 ? value : 15;
}

/**
 * Auf 6 Nachkommastellen (≈ 10 cm) runden, ohne überflüssige Nullen.
 *
 * @param {number} value Koordinate.
 * @return {string} Text.
 */
export function formatCoordinate( value ) {
	return String( Math.round( value * 1e6 ) / 1e6 );
}

/**
 * Link auf openstreetmap.org mit Markierung.
 *
 * @param {Object} attributes Attribute `lat`, `lng`, `zoom`.
 * @return {string|null} Adresse oder null ohne gültige Koordinaten.
 */
export function osmUrl( attributes ) {
	const lat = validLat( attributes.lat );
	const lng = validLng( attributes.lng );
	if ( lat === null || lng === null ) {
		return null;
	}
	const y = formatCoordinate( lat );
	const x = formatCoordinate( lng );
	return `https://www.openstreetmap.org/?mlat=${ y }&mlon=${ x }#map=${ validZoom(
		attributes.zoom
	) }/${ y }/${ x }`;
}

/**
 * Text (z. B. „47.3769, 8.5417“) als Koordinaten lesen.
 *
 * @param {string} text Eingabe.
 * @return {{lat: number, lng: number}|null} Koordinaten oder null.
 */
export function parseCoordinates( text ) {
	const match =
		/^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(
			String( text ?? '' )
		);
	if ( ! match ) {
		return null;
	}
	const lat = validLat( Number( match[ 1 ] ) );
	const lng = validLng( Number( match[ 2 ] ) );
	return lat === null || lng === null ? null : { lat, lng };
}
