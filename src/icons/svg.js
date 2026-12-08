/**
 * Inline-SVG aus den strukturierten Icon-Daten (wie IconLibrary::svg()).
 */
const VIEW_BOX =
	/^(?:-?\d{1,4}(?:\.\d{1,3})? ){2}[1-9]\d{0,3}(?:\.\d{1,3})? [1-9]\d{0,3}(?:\.\d{1,3})?$/;
export const DEFAULT_VIEW_BOX = '0 0 24 24';

/**
 * viewBox eines Icons (wie IconLibrary::view_box()).
 *
 * @param {unknown} value Wert aus den Icon-Daten.
 * @return {string} viewBox.
 */
export function viewBox( value ) {
	return typeof value === 'string' && VIEW_BOX.test( value )
		? value
		: DEFAULT_VIEW_BOX;
}

const ALLOWED = {
	path: [ 'd' ],
	circle: [ 'cx', 'cy', 'r' ],
	ellipse: [ 'cx', 'cy', 'rx', 'ry' ],
	rect: [ 'x', 'y', 'width', 'height', 'rx', 'ry' ],
	line: [ 'x1', 'y1', 'x2', 'y2' ],
	polyline: [ 'points' ],
	polygon: [ 'points' ],
};

/** Darstellung eigener Icons: Attribut → React-Prop. */
const EXTRA = {
	fill: 'fill',
	'fill-opacity': 'fillOpacity',
	'fill-rule': 'fillRule',
	opacity: 'opacity',
	stroke: 'stroke',
	'stroke-linecap': 'strokeLinecap',
	'stroke-linejoin': 'strokeLinejoin',
	'stroke-opacity': 'strokeOpacity',
	'stroke-width': 'strokeWidth',
	transform: 'transform',
};

/**
 * @param {Object} props
 * @param {Object} props.icon Icon-Daten (Format von icons.json).
 * @return {Element} SVG (dekorativ).
 */
export function IconShapes( { icon } ) {
	const paint =
		icon.t === 'f'
			? { fill: 'currentColor' }
			: {
					fill: 'none',
					stroke: 'currentColor',
					strokeWidth: 2,
					strokeLinecap: 'round',
					strokeLinejoin: 'round',
				};
	return (
		<svg
			className="cf65-icon"
			viewBox={ viewBox( icon.v ) }
			aria-hidden="true"
			focusable="false"
			{ ...paint }
		>
			{ icon.e.map( ( [ Tag, attrs ], index ) => {
				if ( ! ALLOWED[ Tag ] ) {
					return null;
				}
				const props = {};
				for ( const key of ALLOWED[ Tag ] ) {
					if ( attrs[ key ] !== undefined ) {
						props[ key ] = attrs[ key ];
					}
				}
				for ( const [ key, prop ] of Object.entries( EXTRA ) ) {
					if ( attrs[ key ] !== undefined ) {
						props[ prop ] = attrs[ key ];
					}
				}
				return <Tag key={ index } { ...props } />;
			} ) }
		</svg>
	);
}
