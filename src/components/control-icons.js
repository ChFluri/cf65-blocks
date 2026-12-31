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
	'M20 4 10.5 13.5M20 4l-7 12-3.5-3.5zM9 13c-3 0-3.5 2-3.5 3.500S4.5 19 3.5 19.500C8 21 11.5 19.5 11.5 15.500z'
);
export const advancedIcon = svg(
	'M4 7h9m4 0h3M4 17h3m4 0h9M15 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM9 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4z'
);

export const deviceIcons = {
	Desktop: svg( 'M3.5 5h17v11h-17zM9 19.500h6M12 16v3.5' ),
	Tablet: svg( 'M6 3.500h12v17H6zM10.5 17.500h3' ),
	Mobile: svg( 'M8 3.500h8v17H8zM11 17.500h2' ),
};

export const hoverIcon = svg( 'M6 4l12.5 7.5-5.5 1.5-2.5 5.500z' );
export const resetIcon = svg( 'M5 5v4.500h4.500M5.5 9.500A7 7 0 1 1 5 13' );

/** Textausrichtung. */
export const textAlignIcons = {
	left: svg( 'M4 6h16M4 10h10M4 14h16M4 18h10' ),
	center: svg( 'M4 6h16M7 10h10M4 14h16M7 18h10' ),
	right: svg( 'M4 6h16M10 10h10M4 14h16M10 18h10' ),
	justify: svg( 'M4 6h16M4 10h16M4 14h16M4 18h16' ),
};

/** Lage auf der senkrechten Achse. */
export const verticalIcons = {
	start: svg(
		'M4 4h16v1.500H4zM7 7.500h3.500V15H7zM13.5 7.500H17V12h-3.500z',
		true
	),
	center: svg(
		'M4 11.250h16v1.500H4zM7 7h3.500v10H7zM13.5 8.500H17v7h-3.500z',
		true
	),
	end: svg(
		'M4 18.500h16V20H4zM7 9h3.500v7.500H7zM13.5 12H17v4.500h-3.500z',
		true
	),
	stretch: svg(
		'M4 3.500h16V5H4zM4 19h16v1.500H4zM7 7h3.500v10H7zM13.5 7H17v10h-3.500z',
		true
	),
};

/** Lage auf der waagrechten Achse. */
export const horizontalIcons = {
	start: svg(
		'M4 4h1.500v16H4zM7.5 7H15v3.500H7.500zM7.5 13.500H12V17H7.500z',
		true
	),
	center: svg(
		'M11.25 4h1.500v16h-1.500zM7 7h10v3.500H7zM8.5 13.500h7V17h-7z',
		true
	),
	end: svg(
		'M18.5 4H20v16h-1.500zM9 7h7.500v3.500H9zM12 13.500h4.500V17H12z',
		true
	),
};

/** Linienarten für Rahmen. */
export const lineIcons = {
	none: svg( 'M6 6l12 12M18 6 6 18' ),
	solid: svg( 'M3 11h18v2H3z', true ),
	dashed: svg(
		'M3 11h4.500v2H3zM9.75 11h4.500v2h-4.500zM16.5 11H21v2h-4.500z',
		true
	),
	dotted: svg(
		'M4 11h2v2H4zM8.6 11h2v2h-2zM13.3 11h2v2h-2zM18 11h2v2h-2z',
		true
	),
	double: svg( 'M3 9h18v1.500H3zM3 13.500h18V15H3z', true ),
};
