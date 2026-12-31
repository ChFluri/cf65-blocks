/**
 * Werte pro Gerät und Seite: setzen und ermitteln, was ohne eigene Angabe gilt.
 */

/** Geräte, deren Wert ohne eigene Angabe gilt, das nächste zuerst. */
export const LARGER = {
	desktop: [],
	tablet: [ 'desktop' ],
	mobile: [ 'tablet', 'desktop' ],
};

/**
 * Setzt oder entfernt den Wert eines Geräts.
 *
 * @param {Object|undefined} values Werte pro Gerät.
 * @param {string}           device Gerät.
 * @param {string|undefined} next   Neuer Wert.
 * @return {Object|undefined} Neues Objekt; undefined ohne Werte.
 */
export function withDeviceValue( values, device, next ) {
	const updated = { ...values };
	if ( next === undefined || next === '' ) {
		delete updated[ device ];
	} else {
		updated[ device ] = next;
	}
	return Object.keys( updated ).length ? updated : undefined;
}

/**
 * @typedef {Object} Side
 * @property {string}  attribute Attribut.
 * @property {string}  label     Name, z. B. „Oben“.
 * @property {Element} [icon]    Icon.
 * @property {string}  [shared]  Gemeinsames Attribut, das ohne eigenen Wert gilt.
 * @property {boolean} [plain]   Ein Wert für alle Geräte, auch wenn die übrigen pro Gerät gelten.
 */

/**
 * Wert, der für eine Seite ohne eigene Angabe gilt (wie die Kaskade im CSS).
 *
 * @param {Object}  attributes   Attribute.
 * @param {Side}    side         Seite.
 * @param {string}  device       Gerät.
 * @param {boolean} [responsive] Werte pro Gerät.
 * @return {string|undefined} Länge.
 */
export function inheritedLength( attributes, side, device, responsive = true ) {
	const own = attributes[ side.attribute ];
	const shared = side.shared ? attributes[ side.shared ] : undefined;
	if ( ! responsive ) {
		return shared;
	}
	// Ein gemeinsamer Wert ohne Geräte steht im CSS bei Desktop.
	const common = typeof shared === 'string' ? { desktop: shared } : shared;
	let value = common?.[ device ];
	for ( const larger of LARGER[ device ] ) {
		value ??= own?.[ larger ] ?? common?.[ larger ];
	}
	return value;
}
