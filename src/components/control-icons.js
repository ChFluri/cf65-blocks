/**
 * Eigene Icons der Seitenleiste (24er-Raster, erben die Textfarbe).
 */

/**
 * @param {string}  d      Pfad.
 * @param {boolean} [fill] Gefüllt statt Linie.
 * @return {Element} SVG.
 */
const svg = ( d, fill = false ) => (
	<svg
		viewBox="0 0 24 24"
		width="24"
		height="24"
		aria-hidden="true"
		focusable="false"
	>
		<path
			d={ d }
			style={
				fill
					? { fill: 'currentColor', stroke: 'none' }
					: { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 }
			}
		/>
	</svg>
);

export const layoutIcon = svg( 'M4 5h16v14H4zM4 9.5h16M10 9.5V19' );
export const styleIcon = svg(
	'M20 4 10.5 13.5M20 4l-7 12-3.5-3.5zM9 13c-3 0-3.5 2-3.5 3.5S4.5 19 3.5 19.5C8 21 11.5 19.5 11.5 15.5z'
);
export const advancedIcon = svg(
	'M4 7h9m4 0h3M4 17h3m4 0h9M15 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM9 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4z'
);

export const deviceIcons = {
	Desktop: svg( 'M3.5 5h17v11h-17zM9 19.5h6M12 16v3.5' ),
	Tablet: svg( 'M6 3.5h12v17H6zM10.5 17.5h3' ),
	Mobile: svg( 'M8 3.5h8v17H8zM11 17.5h2' ),
};

export const hoverIcon = svg( 'M6 4l12.5 7.5-5.5 1.5-2.5 5.5z' );
export const resetIcon = svg( 'M5 5v4.5h4.5M5.5 9.5A7 7 0 1 1 5 13' );

/** Textausrichtung. */
export const textAlignIcons = {
	left: svg( 'M4 6h16M4 10h10M4 14h16M4 18h10' ),
	center: svg( 'M4 6h16M7 10h10M4 14h16M7 18h10' ),
	right: svg( 'M4 6h16M10 10h10M4 14h16M10 18h10' ),
	justify: svg( 'M4 6h16M4 10h16M4 14h16M4 18h16' ),
};

/** Lage auf der senkrechten Achse. */
export const verticalIcons = {
	start: svg( 'M4 4h16v1.5H4zM7 7.5h3.5V15H7zM13.5 7.5H17V12h-3.5z', true ),
	center: svg( 'M4 11.25h16v1.5H4zM7 7h3.5v10H7zM13.5 8.5H17v7h-3.5z', true ),
	end: svg( 'M4 18.5h16V20H4zM7 9h3.5v7.5H7zM13.5 12H17v4.5h-3.5z', true ),
	baseline: svg( 'M4 15h16v1.5H4zM7 6h3.5v9H7zM13.5 9H17v6h-3.5z', true ),
	stretch: svg(
		'M4 3.5h16V5H4zM4 19h16v1.5H4zM7 7h3.5v10H7zM13.5 7H17v10h-3.5z',
		true
	),
};

/** Lage auf der waagrechten Achse. */
export const horizontalIcons = {
	start: svg( 'M4 4h1.5v16H4zM7.5 7H15v3.5H7.5zM7.5 13.5H12V17H7.5z', true ),
	center: svg(
		'M11.25 4h1.5v16h-1.5zM7 7h10v3.5H7zM8.5 13.5h7V17h-7z',
		true
	),
	stretch: svg(
		'M3.5 4H5v16H3.5zM19 4h1.5v16H19zM7 7h10v3.5H7zM7 13.5h10V17H7z',
		true
	),
	end: svg( 'M18.5 4H20v16h-1.5zM9 7h7.5v3.5H9zM12 13.5h4.5V17H12z', true ),
};

/** Linienarten für Rahmen. */
export const lineIcons = {
	none: svg( 'M6 6l12 12M18 6 6 18' ),
	solid: svg( 'M3 11h18v2H3z', true ),
	dashed: svg(
		'M3 11h4.5v2H3zM9.75 11h4.5v2h-4.5zM16.5 11H21v2h-4.5z',
		true
	),
	dotted: svg(
		'M4 11h2v2H4zM8.6 11h2v2h-2zM13.3 11h2v2h-2zM18 11h2v2h-2z',
		true
	),
	double: svg( 'M3 9h18v1.5H3zM3 13.5h18V15H3z', true ),
};

/** Verteilung des freien Raums, senkrecht und waagrecht. */
export const spreadIcons = {
	'space-between': {
		vertical: svg(
			'M4 3.5h16V5H4zM4 19h16v1.5H4zM7 6.5h10V9H7zM7 15h10v2.5H7z',
			true
		),
		horizontal: svg(
			'M3.5 4H5v16H3.5zM19 4h1.5v16H19zM6.5 7H9v10H6.5zM15 7h2.5v10H15z',
			true
		),
	},
	'space-around': {
		vertical: svg(
			'M4 3.5h16V5H4zM4 19h16v1.5H4zM7 7.5h10V10H7zM7 14h10v2.5H7z',
			true
		),
		horizontal: svg(
			'M3.5 4H5v16H3.5zM19 4h1.5v16H19zM7.5 7H10v10H7.5zM14 7h2.5v10H14z',
			true
		),
	},
	'space-evenly': {
		vertical: svg(
			'M7 4.5h10V7H7zM7 10.75h10v2.5H7zM7 17h10v2.5H7z',
			true
		),
		horizontal: svg(
			'M4.5 7H7v10H4.5zM10.75 7h2.5v10h-2.5zM17 7h2.5v10H17z',
			true
		),
	},
};

/** Anordnung der Blöcke. */
export const directionIcons = {
	column: svg( 'M6 4.5h12v6H6zM6 13.5h12v6H6z' ),
	row: svg( 'M4.5 6h6v12h-6zM13.5 6h6v12h-6z' ),
};

/**
 * @param {string} d Pfad der Seite oder Ecke.
 * @return {Element} Rahmen mit hervorgehobener Seite.
 */
const side = ( d ) => (
	<svg
		viewBox="0 0 24 24"
		width="24"
		height="24"
		aria-hidden="true"
		focusable="false"
	>
		<path
			d="M5 5h14v14H5z"
			style={ {
				fill: 'none',
				stroke: 'currentColor',
				strokeWidth: 1,
				opacity: 0.3,
			} }
		/>
		<path
			d={ d }
			style={ { fill: 'none', stroke: 'currentColor', strokeWidth: 3 } }
		/>
	</svg>
);
export const sideIcons = {
	top: side( 'M5 5h14' ),
	right: side( 'M19 5v14' ),
	bottom: side( 'M5 19h14' ),
	left: side( 'M5 5v14' ),
	block: side( 'M5 5h14M5 19h14' ),
	inline: side( 'M5 5v14M19 5v14' ),
	topLeft: side( 'M5 11V5h6' ),
	topRight: side( 'M13 5h6v6' ),
	bottomRight: side( 'M19 13v6h-6' ),
	bottomLeft: side( 'M11 19H5v-6' ),
};
export const sidesIcon = svg( 'M8 4.5h8M8 19.5h8M4.5 8v8M19.5 8v8' );
export const cornersIcon = svg(
	'M4.5 9V4.5H9M15 4.5h4.5V9M19.5 15v4.5H15M9 19.5H4.5V15'
);
