/**
 * Wechsel der Anordnung in einer Spalte.
 */

/**
 * @param {string|undefined} value Wert.
 * @return {boolean|undefined} Ob er nur auf der Hauptachse gilt.
 */
const onlyMain = ( value ) => value?.startsWith( 'space-' );

/**
 * Behält pro Gerät nur Werte, die auf der neuen Achse gelten.
 *
 * @param {Object|undefined}           values Werte pro Gerät.
 * @param {(value: string) => boolean} drop   Welche entfallen.
 * @return {Object|undefined} Werte.
 */
function without( values, drop ) {
	const entries = Object.entries( values ?? {} ).filter(
		( [ , value ] ) => ! drop( value )
	);
	return entries.length ? Object.fromEntries( entries ) : undefined;
}

/**
 * Attribute nach dem Wechsel der Anordnung.
 *
 * @param {Object}           attributes Attribute.
 * @param {string|undefined} next       Neue Anordnung.
 * @return {Object} Geänderte Attribute.
 */
export function changeDirection( attributes, next ) {
	const isRow = attributes.innerDirection === 'row';
	if ( isRow === ( next === 'row' ) ) {
		return { innerDirection: next };
	}
	return {
		innerDirection: next,
		justifyContent: without(
			attributes.alignItems,
			( value ) => value === 'stretch'
		),
		alignItems: without( attributes.justifyContent, onlyMain ),
		// Beides wirkt nur untereinander.
		contentWidth: undefined,
		contentPosition: undefined,
		lastToEnd: undefined,
	};
}
