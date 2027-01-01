/**
 * Klassen, die nicht gespeichert werden: Im Frontend setzt sie der Server
 * (ScrollerRenderer::classes()), im Editor dieser Spiegel.
 */

/**
 * @param {Object} attributes Attribute.
 * @return {string[]} Klassen für den Wrapper.
 */
export function runtimeClasses( attributes ) {
	const {
		showArrows,
		arrowPosition,
		scrollbar,
		scrollbarSize,
		scrollbarRadius,
	} = attributes;
	return [
		showArrows &&
			[ 'top', 'sides' ].includes( arrowPosition ) &&
			`has-arrows-${ arrowPosition }`,
		scrollbar !== 'none' &&
			( scrollbarSize || scrollbarRadius ) &&
			'has-scrollbar-style',
	].filter( Boolean );
}
