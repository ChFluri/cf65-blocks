/**
 * Stil-Attribute, die Text, Überschrift und Untertitel gemeinsam haben.
 */
export const TEXT_STYLES = [
	'textAlign',
	'fontSize',
	'fontWeight',
	'fontFamily',
	'fontStyle',
	'lineHeight',
	'letterSpacing',
	'textTransform',
	'textDecoration',
	'textColor',
	'textColorHover',
	'textColor2',
	'textColor2Hover',
	'textGradientAngle',
	'textShadow',
	'textShadowHover',
];

/**
 * Attribute für die Umwandlung in einen anderen Textblock (ohne uniqueId,
 * die vergibt der neue Block).
 *
 * @param {Object} attributes Quell-Attribute.
 * @return {Object} Inhalt, Stile, Anker und Klassen.
 */
export const textAttributes = ( attributes ) =>
	Object.fromEntries(
		[ 'content', ...TEXT_STYLES, 'anchor', 'className' ].map( ( name ) => [
			name,
			attributes[ name ],
		] )
	);
