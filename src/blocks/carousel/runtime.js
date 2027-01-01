/**
 * Klassen, die nicht gespeichert werden: Im Frontend setzt sie der Server
 * (CarouselRenderer::classes()), im Editor dieser Spiegel.
 */

/**
 * @param {Object} attributes Attribute.
 * @return {string[]} Klassen für den Wrapper.
 */
export function runtimeClasses( attributes ) {
	const { showArrows, arrowPosition, dotStyle } = attributes;
	return [
		showArrows !== false &&
			[ 'top', 'sides', 'outside' ].includes( arrowPosition ) &&
			`has-arrows-${ arrowPosition }`,
		attributes.controlsOverlay === true && 'has-controls-overlay',
		dotStyle === 'solid' && 'has-dots-solid',
		attributes.hideArrowsMobile === true && 'hide-arrows-mobile',
		attributes.hideDotsMobile === true && 'hide-dots-mobile',
	].filter( Boolean );
}

/**
 * Folien nebeneinander auf einem Gerät (1 beim Überblenden).
 *
 * @param {Object}                      attributes Attribute.
 * @param {'desktop'|'tablet'|'mobile'} device     Gerät.
 * @return {number} Anzahl, mindestens 1.
 */
export function slidesOn( attributes, device ) {
	const { transition, slidesToShow = {} } = attributes;
	const value =
		{
			mobile: slidesToShow.mobile ?? slidesToShow.tablet,
			tablet: slidesToShow.tablet,
		}[ device ] ?? slidesToShow.desktop;
	return transition === 'fade'
		? 1
		: Math.max( 1, Math.round( Number( value ) ) || 1 );
}
