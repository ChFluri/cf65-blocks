/**
 * Tastatur der Reiterleiste (WAI-ARIA Authoring Practices, „Tabs“):
 * Pfeiltasten wechseln zum vorigen/nächsten Reiter (am Ende wieder vorne),
 * Pos1/Ende zum ersten/letzten. Horizontal gelten ←/→; vertikal zusätzlich
 * ↑/↓ (auf Mobilgeräten stehen senkrechte Reiter nebeneinander).
 *
 * @param {string}  key      `KeyboardEvent.key`.
 * @param {number}  index    Aktueller Reiter.
 * @param {number}  length   Anzahl Reiter.
 * @param {boolean} vertical Senkrechte Reiterleiste.
 * @return {number|null} Neuer Reiter oder null (Taste nicht zuständig).
 */
export function nextIndex( key, index, length, vertical = false ) {
	if ( length < 1 || index < 0 || index >= length ) {
		return null;
	}
	const previous = [ 'ArrowLeft', ...( vertical ? [ 'ArrowUp' ] : [] ) ];
	const next = [ 'ArrowRight', ...( vertical ? [ 'ArrowDown' ] : [] ) ];
	if ( previous.includes( key ) ) {
		return ( index - 1 + length ) % length;
	}
	if ( next.includes( key ) ) {
		return ( index + 1 ) % length;
	}
	switch ( key ) {
		case 'Home':
			return 0;
		case 'End':
			return length - 1;
		default:
			return null;
	}
}
