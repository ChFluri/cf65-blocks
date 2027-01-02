/**
 * Greenshift-Blöcke in cf65-Blöcke umrechnen.
 *
 * Greenshift speichert Werte pro Gerät als Liste `[ Desktop, Tablet, Handy
 * quer, Handy ]`, leere Stellen erben vom grösseren Gerät. Farben des Themes
 * stehen als `var(--wp--preset--…, Ersatz)`.
 */
import { sanitizeLength, sanitizeShadow } from '../security/sanitize';
import Reader from './reader';
import {
	axisValues,
	capital,
	columnWidths,
	compact,
	CONTENT_WIDTHS,
	GRADIENT,
	sideValues,
	WEIGHTS,
} from './stackable';
import {
	add,
	color,
	DEVICES,
	isEmpty,
	length,
	responsive,
	SIDES,
} from './values';

export const PREFIX = 'greenshift-blocks/';

/** Ohne Wirkung auf die Darstellung oder über einen anderen Weg gelesen. */
const IGNORED =
	/^(?:id|className|align|anchor|metadata|lock|displayStyles|isVariation|visualBuilder|htmlTag|gutterClassName|gutterclass|enableExtendedWidth|inlineCssStyles|dynamicAttributes|postDate|poster|provider|rowLayout|brp_rowLayout|csstransform\.(?:time|easing)|animation\.(?:easing|onlyonce)|.*\.?(?:locked|hoverClass|relativeHover|enable|custom|customEnabled)|.*(?:originalWidth|originalHeight|mediaid|ImageId|lazyload))$/;

/** Klassen, die Greenshift und der Editor selbst vergeben. */
const OWN_CLASS =
	/^(?:gspb[-_].*|gs-.*|wp-block-.*|is-style-.*|has-.*|border-animation|align(?:wide|full|left|right|center))$/;

const TEXT_ALIGN = { left: 'left', center: 'center', right: 'right' };
const FLEX_TEXT = {
	'flex-start': 'left',
	start: 'left',
	left: 'left',
	center: 'center',
	'flex-end': 'right',
	end: 'right',
	right: 'right',
};
const keep = ( ...values ) =>
	Object.fromEntries( values.map( ( value ) => [ value, value ] ) );
const ALIGN = keep( 'flex-start', 'center', 'flex-end', 'stretch' );
const JUSTIFY = {
	...ALIGN,
	...keep( 'space-between', 'space-around', 'space-evenly' ),
};
const ZERO = { desktop: '0' };

// * Wert eines Geräts, sonst der des nächstgrösseren.
const inherited = ( values, device ) =>
	DEVICES.slice( 0, DEVICES.indexOf( device ) + 1 )
		.map( ( key ) => values?.[ key ] )
		.findLast( Boolean );

const CORNERS = [ 'topLeft', 'topRight', 'bottomRight', 'bottomLeft' ];

const isRecord = ( value ) =>
	typeof value === 'object' && value !== null && ! Array.isArray( value );

/** Liest einen Greenshift-Block; Attribute über ihren Pfad (`spacing.margin`). */
class GreenshiftReader extends Reader {
	/**
	 * @param {string} path Pfad.
	 * @return {unknown} Rohwert.
	 */
	raw( path ) {
		return path
			.split( '.' )
			.reduce( ( value, key ) => value?.[ key ], this.attrs );
	}

	get( path ) {
		this.used.add( path );
		const value = this.raw( path );
		return isEmpty( value ) ? undefined : value;
	}

	clean( path, value ) {
		if ( value === undefined && ! isEmpty( this.raw( path ) ) ) {
			this.used.delete( path );
		}
		return value;
	}

	/**
	 * @param {string} path Pfad.
	 * @return {string|undefined} Farbe.
	 */
	color( path ) {
		const value = this.get( path );
		return this.clean(
			path,
			color( Array.isArray( value ) ? value[ 0 ] : value )
		);
	}

	each( path, convert, unit = 'px' ) {
		const value = this.get( path );
		const list = Array.isArray( value ) ? value : [ value ];
		const result = responsive(
			Object.fromEntries(
				[ list[ 0 ], list[ 1 ], list[ 3 ] ?? list[ 2 ] ].map(
					( item, i ) => [
						DEVICES[ i ],
						isEmpty( item ) ? undefined : convert( item, unit ),
					]
				)
			)
		);
		return this.clean( path, result );
	}

	/**
	 * Vier Seiten pro Gerät; Seiten ohne Wert erben vom grösseren Gerät.
	 *
	 * @param {string} path Pfad.
	 * @return {Object|undefined} `{ desktop: { top, … }, … }`.
	 */
	sides( path ) {
		const all = Object.fromEntries(
			SIDES.map( ( side ) => [
				side,
				this.each( `${ path }.${ side }`, size ),
			] )
		);
		const result = {};
		const own = {};
		for ( const device of DEVICES ) {
			const set = SIDES.filter( ( side ) => all[ side ]?.[ device ] );
			set.forEach( ( side ) => ( own[ side ] = all[ side ][ device ] ) );
			if ( set.length ) {
				result[ device ] = { ...own };
			}
		}
		return Object.keys( result ).length ? result : undefined;
	}

	get className() {
		const own = String( this.attrs.className ?? '' )
			.split( /\s+/ )
			.filter( ( name ) => name && ! OWN_CLASS.test( name ) );
		return own.length ? own.join( ' ' ) : undefined;
	}

	get anchor() {
		const id = this.attrs.anchor || this.root?.id;
		// Die eigene Kennung von Greenshift ist kein Sprungziel.
		return id && ! id.includes( 'gsbp-' ) ? id : undefined;
	}

	get unused() {
		const left = new Set();
		const visit = ( value, path ) => {
			if (
				isEmpty( value ) ||
				[ ...this.used ].some(
					( used ) => path === used || path.startsWith( `${ used }.` )
				) ||
				IGNORED.test( path )
			) {
				return;
			}
			if ( ! isRecord( value ) ) {
				left.add( path );
				return;
			}
			for ( const [ key, inner ] of Object.entries( value ) ) {
				visit( inner, path ? `${ path }.${ key }` : key );
			}
		};
		visit( this.attrs, '' );
		return [ ...left ];
	}
}

// * Länge oder Schlüsselwort (`auto`, `fit-content`), sonst undefined.
function size( value, unit = 'px' ) {
	return (
		length( value, unit ) ??
		( /^(?:auto|fit-content|max-content|min-content)$/.test( value )
			? value
			: undefined )
	);
}

const isLengths = ( values ) =>
	Object.values( values ).every(
		( value ) => sanitizeLength( value ) !== null
	);

// * Werte pro Gerät in ein Attribut, sonst als eigenes CSS.
function put( block, attributes, key, property, values, selector = '&' ) {
	if ( ! values ) {
		return;
	}
	if ( isLengths( values ) ) {
		attributes[ key ] = values;
	} else {
		block.cssEach( selector, property, values );
	}
}

/**
 * Schatten aus Einzelwerten, mit zweitem Schatten.
 *
 * @param {GreenshiftReader} block  Block.
 * @param {string}           path   Pfad.
 * @param {string}           suffix `Hover` oder leer.
 * @return {string|undefined} Wert von `box-shadow`.
 */
function shadow( block, path, suffix = '' ) {
	const list = [ '', '2' ].map( ( number ) => {
		const tint = block.color( `${ path }.color${ number }${ suffix }` );
		const parts = [ 'hoffset', 'voffset', 'blur', 'spread' ].map(
			( key ) =>
				length(
					block.get( `${ path }.${ key }${ number }${ suffix }` )
				) ?? '0'
		);
		const inset = block.get( `${ path }.position${ number }${ suffix }` );
		return (
			tint &&
			parts.some( ( part ) => part !== '0' ) &&
			`${ inset === 'inset' ? 'inset ' : '' }${ parts.join(
				' '
			) } ${ tint }`
		);
	} );
	return list.filter( Boolean ).join( ', ' ) || undefined;
}

/**
 * Rahmen und Eckenradius.
 *
 * @param {GreenshiftReader} block Block.
 * @return {{attributes: Object, radius?: Object}} Attribute und Radius pro Gerät.
 */
function border( block ) {
	const attributes = {};
	const style = {};
	const width = {};
	const tint = {};
	for ( const side of [ 'all', ...SIDES ] ) {
		style[ side ] = block.each( `border.style.${ side }`, String );
		width[ side ] = block.lengths( `border.size.${ side }` );
		tint[ side ] = block.each( `border.color.${ side }`, color );
	}
	const on = ( side ) =>
		Object.values( style[ side ] ?? {} ).some( ( v ) => v !== 'none' ) &&
		width[ side ];
	const active = on( 'all' ) ? [ 'all' ] : SIDES.filter( on );
	if ( active.length ) {
		const [ first ] = active;
		attributes.styleBorderStyle = Object.values( style[ first ] ).find(
			( value ) => value !== 'none'
		);
		attributes.styleBorderColor = Object.values( tint[ first ] ?? {} )[ 0 ];
		attributes.styleBorderColorHover = block.color(
			`border.colorHover.${ first }`
		);
		for ( const side of active ) {
			if (
				side === 'all' &&
				Object.keys( width.all ).join() === 'desktop'
			) {
				attributes.styleBorderWidth = width.all.desktop;
				continue;
			}
			for ( const name of side === 'all' ? SIDES : [ side ] ) {
				attributes[ `styleBorderWidth${ capital( name ) }` ] = {
					// Erst auf dem kleineren Gerät ein Rahmen.
					...( ! width[ side ].desktop && ZERO ),
					...width[ side ],
				};
			}
		}
		for ( const side of active ) {
			const property =
				side === 'all' ? 'border-color' : `border-${ side }-color`;
			for ( const device of DEVICES ) {
				const value = tint[ side ]?.[ device ];
				if ( value && value !== attributes.styleBorderColor ) {
					block.css( '&', property, value, device );
				}
			}
		}
	}

	const corners = CORNERS.map( ( corner ) =>
		block.lengths( `border.borderRadius.values.${ corner }` )
	);
	const known = corners.find( Boolean );
	if ( ! known ) {
		return { attributes };
	}
	const same = corners.every(
		( corner ) => JSON.stringify( corner ) === JSON.stringify( known )
	);
	if ( same ) {
		attributes.styleBorderRadius = known.desktop;
	} else {
		corners.forEach( ( corner, i ) => {
			attributes[ `styleBorderRadius${ capital( CORNERS[ i ] ) }` ] =
				corner?.desktop;
		} );
	}
	for ( const device of [ 'tablet', 'mobile' ] ) {
		if ( corners.some( ( corner ) => corner?.[ device ] ) ) {
			const list = corners.map(
				( corner ) => corner?.[ device ] ?? corner?.desktop ?? '0'
			);
			block.css(
				'&',
				'border-radius',
				same ? list[ 0 ] : list.join( ' ' ),
				device
			);
		}
	}
	return { attributes, radius: same ? known : undefined };
}

// * Lage eines Bildes: `{ x: 0.5, y: 1 }` → `50% 100%`.
const place = ( value ) =>
	isRecord( value ) &&
	[ value.x, value.y ].every( ( part ) => Number.isFinite( Number( part ) ) )
		? [ value.x, value.y ].map(
				( part ) => `${ Math.round( Number( part ) * 100 ) }%`
			)
		: undefined;

/**
 * Hintergrundbild aus `background` oder `overlay`.
 *
 * @param {GreenshiftReader} block Block.
 * @param {string}           path  Pfad.
 * @return {Object|undefined} Attribute; undefined ohne Bild.
 */
function picture( block, path ) {
	const urls = block.each( `${ path }.image`, ( value ) => ( {
		url: String( value ),
	} ) );
	if ( ! urls ) {
		return undefined;
	}
	const attributes = {};
	const { desktop, ...smaller } = urls;
	attributes.styleBackgroundImage = desktop;
	if ( Object.keys( smaller ).length ) {
		attributes.styleBackgroundImages = smaller;
	}
	const sizes = block.each( `${ path }.size`, String );
	attributes.styleBackgroundSize = sizes?.desktop ?? 'auto';
	const repeat = block.each( `${ path }.repeat`, String );
	attributes.styleBackgroundRepeat = repeat?.desktop ?? 'repeat';
	for ( const device of [ 'tablet', 'mobile' ] ) {
		block.css( '&', 'background-size', sizes?.[ device ], device );
		block.css( '&', 'background-repeat', repeat?.[ device ], device );
	}
	const places = block.each( `${ path }.positionImage`, place );
	for ( const [ i, axis ] of [ 'X', 'Y' ].entries() ) {
		const values = responsive(
			Object.fromEntries(
				DEVICES.map( ( device ) => [
					device,
					places?.[ device ]?.[ i ],
				] )
			)
		);
		if ( values ) {
			attributes[ `styleBackgroundFocus${ axis }` ] = values;
		}
	}
	return attributes;
}

/**
 * Hintergrund: Farbe, Verlauf und Bild.
 *
 * @param {GreenshiftReader} block Block.
 * @return {Object} Attribute.
 */
function background( block ) {
	const attributes = {
		styleBackgroundColor: block.color( 'background.color' ),
		styleBackgroundColorHover: block.color( 'background.hoverColor' ),
	};
	const gradient =
		block.get( 'background.backgroundState' ) === 'Gradient'
			? block.get( 'background.gradient' )
			: undefined;
	// Ohne „Gradient“ gibt Greenshift einen gespeicherten Verlauf nicht aus.
	block.used.add( 'background.gradient' );
	const stops = gradient && GRADIENT.exec( gradient );
	const [ from, to ] = stops
		? [ stops[ 2 ], stops[ 3 ] ].map( ( stop ) => color( stop.trim() ) )
		: [];
	if ( from && to ) {
		attributes.styleBackgroundColor = from;
		attributes.styleBackgroundColor2 = to;
		attributes.styleBackgroundAngle = `${ Number( stops[ 1 ] ) }deg`;
	} else if ( gradient ) {
		block.css( '&', 'background-image', gradient );
	}
	return { ...attributes, ...picture( block, 'background' ) };
}

const MOTION = /^(?:fade|zoom-in|zoom-out)(?:-(up|down|left|right))?$/;
const SHIFTS = {
	up: { y: '100px' },
	down: { y: '-100px' },
	left: { x: '100px' },
	right: { x: '-100px' },
};

/**
 * Was jeder Block haben kann: Abstand, Breite, Lage, Drehung, Sichtbarkeit,
 * Bewegung und eigenes CSS.
 *
 * @param {GreenshiftReader} block             Block.
 * @param {Object}           [options]
 * @param {boolean}          [options.noTheme] Ränder des Themes aufheben.
 * @param {boolean}          [options.width]   Breite auf den Block setzen.
 * @return {Object} Attribute.
 */
function common( block, { noTheme = false, width = true } = {} ) {
	const attributes = {
		className: block.className,
		anchor: block.anchor,
	};
	if ( noTheme ) {
		attributes.styleMarginTop = ZERO;
		attributes.styleMarginBottom = ZERO;
	}
	const margin = block.sides( 'spacing.margin.values' );
	if ( margin ) {
		const own = sideValues( block, margin, 'styleMargin', {
			property: ( side ) => `margin-${ side }`,
		} );
		Object.assign( attributes, own );
		if ( noTheme ) {
			for ( const key of [ 'styleMarginTop', 'styleMarginBottom' ] ) {
				attributes[ key ] = { ...ZERO, ...own[ key ] };
			}
		}
	}

	// Breite und Höhe.
	const active = ( key ) => block.get( `blockWidth.${ key }` ) === 'custom';
	if ( active( 'widthType' ) ) {
		if ( width ) {
			block.cssEach(
				'&',
				'width',
				block.each( 'blockWidth.customWidth.value', size )
			);
		}
		put(
			block,
			attributes,
			'styleMaxWidth',
			'max-width',
			// 0 heisst „nicht gesetzt“.
			block.each( 'blockWidth.maxWidth', ( value ) =>
				parseFloat( value ) === 0 ? undefined : size( value )
			)
		);
	}
	if ( active( 'heightType' ) ) {
		block.cssEach(
			'&',
			'height',
			block.each( 'blockWidth.customHeight.value', size )
		);
		const height = block.each( 'blockWidth.minHeight', ( value ) =>
			value === 'initial' ? '0' : size( value )
		);
		if (
			height &&
			Object.values( height ).some( ( v ) => v !== '0' && v !== 'auto' )
		) {
			attributes.minHeight = height;
		}
	}

	// Lage.
	const position = block.each( 'position.positionType', String );
	if ( position ) {
		attributes.stylePosition = position;
	}
	const offset = block.sides( 'position.positions.values' );
	if ( offset ) {
		Object.assign(
			attributes,
			sideValues( block, offset, 'styleOffset', {
				property: ( side ) => side,
			} )
		);
	}
	const layer = block.get( 'position.Zindex' );
	if ( Number.isInteger( Number( layer ) ) ) {
		attributes.styleZIndex = { desktop: String( layer ) };
	}
	attributes.styleOverflow = block.each(
		'spacing.overflow',
		String
	)?.desktop;

	// Transformation.
	const turn = block.each( 'csstransform.rotateZ', ( value ) =>
		Number.isFinite( Number( value ) ) ? `${ Number( value ) }deg` : value
	);
	attributes.styleRotate = turn;
	for ( const axis of [ 'X', 'Y' ] ) {
		attributes[ `styleTranslate${ axis }` ] = block.lengths(
			`csstransform.translate${ axis }`
		);
	}
	const opacity = block.get( 'csstransform.opacity' );
	attributes.styleOpacity =
		opacity === undefined ? undefined : String( opacity );

	const hide = [
		[ 'desktop', 'hideOnDesktop' ],
		[ 'tablet', 'hideOnTablet' ],
		[ 'mobile', 'hideOnMobile' ],
	].filter( ( [ , key ] ) => block.get( `responsive.${ key }` ) );
	if ( hide.length ) {
		attributes.cf65Hide = hide.map( ( [ device ] ) => device );
	}

	const type = block.get( 'animation.type' );
	const motion = MOTION.exec( type ?? '' );
	if ( motion ) {
		const duration = Number( block.get( 'animation.duration' ) );
		const delay = Number( block.get( 'animation.delay' ) );
		attributes.cf65Motion = {
			type: 'entrance',
			preset: 'custom',
			opacity: 0,
			...SHIFTS[ motion[ 1 ] ],
			...( duration > 0 && { duration } ),
			...( delay > 0 && { delay } ),
		};
	} else {
		block.clean( 'animation.type', undefined );
	}
	// Farben, die auf eine umgebende Box reagieren.
	if (
		/"relativeHover":true/.test( JSON.stringify( block.attrs ) ) ||
		/"hoverClass":"gspb/.test( JSON.stringify( block.attrs ) )
	) {
		attributes.styleHoverParent = true;
	}
	return attributes;
}

/** Teile von Greenshift-Blöcken, die eigenes CSS anspricht → unser Teil. */
const PARTS = {
	'.gs-accordion-item': '.cf65-accordion-item',
	'.gs-progressbar__labels': '.cf65-progress-bar__header',
};

/**
 * Eigenes CSS des Blocks. Regeln auf Teile von Greenshift, die es bei uns
 * nicht gibt, bleiben weg und werden gemeldet.
 *
 * @param {GreenshiftReader} block Block.
 * @return {string|undefined} CSS.
 */
function customCss( block ) {
	const text = block.get( 'responsive.customcss' );
	let css;
	if ( typeof text === 'string' ) {
		css = text.replaceAll( '{CURRENT}', '&' );
		for ( const [ from, to ] of Object.entries( PARTS ) ) {
			css = css.replaceAll( from, to );
		}
		if ( /\.(?:gs|gspb|ct)[-_]/.test( css ) ) {
			css = undefined;
			block.clean( 'responsive.customcss', undefined );
		}
	}
	return (
		[ block.customCss, css?.trim() ].filter( Boolean ).join( '\n' ) ||
		undefined
	);
}

// * Fläche: Rahmen, Hintergrund, Schatten, Innenabstand.
const surface = ( block, prefix = 'stylePadding' ) => ( {
	...border( block ).attributes,
	...background( block ),
	...shadows( block ),
	...axisValues( block, block.sides( 'spacing.padding.values' ), prefix ),
} );

function shadows( block ) {
	const value = shadow( block, 'shadow' );
	const hover = shadow( block, 'shadow', 'Hover' );
	const simple = value && sanitizeShadow( value ) !== null;
	if ( value && ! simple ) {
		block.css( '&', 'box-shadow', value );
	}
	return {
		styleShadow: simple ? value : undefined,
		styleShadowHover: sanitizeShadow( hover ) ?? undefined,
	};
}

/**
 * Schrift.
 *
 * @param {GreenshiftReader} block Block.
 * @param {string}           path  Pfad.
 * @return {Object} Attribute.
 */
function typography( block, path = 'typography' ) {
	const at = ( key ) => `${ path }.${ key }`;
	const kind = block.get( at( 'customweight' ) );
	const number = block.get( at( 'customweightnumber' ) );
	const weight = String(
		{ bold: '700', normal: '400', custom: number }[ kind ] ?? kind ?? ''
	);
	const lines = block.each( at( 'line_height' ), ( value ) => {
		if ( parseFloat( value ) === 0 ) {
			return undefined;
		}
		return /^[0-9.]+$/.test( value ) ? `${ value }em` : length( value );
	} );
	block.used.add( at( 'line_height' ) );
	const simple =
		lines &&
		Object.values( lines ).every( ( v ) => /^[0-9.]+em$/.test( v ) );
	if ( lines && ! simple ) {
		block.cssEach( '&', 'line-height', lines );
	}
	const fontSize = block.each( at( 'size' ), ( value, unit ) => {
		const result = length( value, unit );
		// 0 heisst „nicht gesetzt“.
		return result === '0' ? undefined : result;
	} );
	block.used.add( at( 'size' ) );
	const spacing = block.lengths( at( 'letter_spacing' ) );
	const decoration = block.get( at( 'decoration' ) );
	return {
		fontSize,
		fontWeight: WEIGHTS.find( ( item ) => item === weight ),
		lineHeight: simple
			? Object.fromEntries(
					Object.entries( lines ).map( ( [ device, value ] ) => [
						device,
						value.slice( 0, -2 ),
					] )
				)
			: undefined,
		letterSpacing: spacing?.desktop,
		textTransform: block.get( at( 'transform' ) ),
		textDecoration: decoration,
		textColor: block.color( at( 'color' ) ),
		textColorHover: block.color( at( 'colorHover' ) ),
	};
}

// * Meldet nicht übertragene Attribute und räumt leere weg.
function finish( block, name, attributes, inner, context ) {
	const css = customCss( block );
	for ( const value of block.unused ) {
		context.notes.push( { block: block.name, type: 'attribute', value } );
	}
	return {
		name,
		attributes: compact( { ...attributes, customCss: css } ),
		inner,
	};
}

/* ---------------------------------------------------------------- Aufbau */

/**
 * Anordnung der Blöcke in einer Box.
 *
 * @param {GreenshiftReader} block Block.
 * @return {Object} Attribute einer Spalte.
 */
function layout( block ) {
	if ( block.get( 'flexbox.type' ) !== 'flexbox' ) {
		return {};
	}
	const direction = block.each( 'flexbox.flexDirection', String );
	const first = direction?.desktop ?? 'row';
	const gap = block.lengths( 'flexbox.columngap' );
	const rowGap = block.lengths( 'flexbox.rowgap' );
	const wrap = block.each( 'flexbox.flexWrap', String );
	const row = first.startsWith( 'row' );
	const attributes = {
		innerDirection: row ? 'row' : 'column',
		alignItems: block.choice( 'flexbox.alignItems', ALIGN ),
		justifyContent: block.choice( 'flexbox.justifyContent', JUSTIFY ),
	};
	if ( first.endsWith( '-reverse' ) ) {
		block.css( '&', 'flex-direction', first );
	}
	for ( const device of [ 'tablet', 'mobile' ] ) {
		block.css( '&', 'flex-direction', direction?.[ device ], device );
	}
	// Ohne Angabe bricht Greenshift nicht um.
	block.css( '&', 'flex-wrap', wrap?.desktop ?? 'nowrap' );
	for ( const device of [ 'tablet', 'mobile' ] ) {
		block.css( '&', 'flex-wrap', wrap?.[ device ], device );
	}
	if ( gap && rowGap ) {
		block.cssEach( '&', 'column-gap', gap );
		block.cssEach( '&', 'row-gap', rowGap );
	} else if ( gap ) {
		attributes.innerGap = gap;
		if ( Object.values( direction ?? {} ).includes( 'column' ) ) {
			block.css( '&', 'row-gap', '0' );
		}
	} else if ( rowGap ) {
		attributes.innerGap = ZERO;
		block.cssEach( '&', 'row-gap', rowGap );
	}
	return attributes;
}

// * Verhalten eines Blocks in der Flexbox des Elternblocks.
function flexItem( block ) {
	for ( const [ key, property ] of [
		[ 'flexGrow', 'flex-grow' ],
		[ 'flexShrink', 'flex-shrink' ],
		[ 'flexBasis', 'flex-basis' ],
	] ) {
		block.cssEach( '&', property, block.each( key, String ) );
	}
}

const ORDER = ( value ) =>
	Number.isInteger( Number( value ) ) ? String( value ) : undefined;

/**
 * Reihe: Spalten mit Breiten in Zwölfteln oder Prozent.
 *
 * @param {GreenshiftReader} block   Reihe.
 * @param {Object}           context Umgebung.
 * @return {Object|null} Knoten.
 */
function convertRow( block, context ) {
	const columns = block.inner.map( ( raw ) => new GreenshiftReader( raw ) );
	if (
		! columns.length ||
		columns.some( ( { name } ) => name !== `${ PREFIX }row-column` )
	) {
		return null;
	}
	const align = [ 'wide', 'full' ].find(
		( value ) => value === block.attrs.align
	);
	const gap = block.lengths( 'gutterGap' ) ?? ZERO;
	const rowGap = { ...ZERO, ...block.lengths( 'rowGap' ) };
	const shares = columns.map( ( column ) => {
		column.get( 'gutterGap' );
		const units = column.get( 'widthUnit' ) ?? [];
		const own = column.each( 'width', String );
		const twelfth = ( value ) =>
			`${ Math.round( ( Number( value ) / 12 ) * 10000 ) / 100 }%`;
		const base = Number( column.get( 'columnSize' ) ?? 12 );
		const [ tablet, , mobile ] = column.get( 'brp_columnSize' ) ?? [];
		return {
			desktop: own?.desktop
				? length( own.desktop, units[ 0 ] || '%' )
				: twelfth( base ),
			tablet: own?.tablet
				? length( own.tablet, units[ 1 ] || '%' )
				: twelfth( tablet || base ),
			mobile: own?.mobile
				? length( own.mobile, units[ 3 ] || '%' )
				: twelfth( mobile || 12 ),
		};
	} );
	// Jede Spalte gibt die Hälfte des Abstands ab, bei mehr als zwei Spalten
	// pro Zeile ist er deshalb kleiner als angegeben.
	const between = Object.fromEntries(
		DEVICES.filter( ( device ) => gap[ device ] || columns.length > 2 ).map(
			( device ) => {
				const count = Math.round(
					100 / ( parseFloat( shares[ 0 ][ device ] ) || 100 )
				);
				const own =
					gap[ device ] ??
					( device === 'mobile' ? gap.tablet : undefined ) ??
					gap.desktop ??
					'0';
				const [ , number, unit ] = /^([0-9.]+)(.*)$/.exec( own ) ?? [];
				return [
					device,
					count > 2 && number
						? length(
								( number * count ) / ( 2 * ( count - 1 ) ),
								unit || 'px'
							)
						: own,
				];
			}
		)
	);
	const { widths, perRow, wrap, gapMode } = columnWidths(
		shares.map( ( share ) => {
			const width = { ...share };
			if ( width.mobile === '100%' ) {
				delete width.mobile;
			}
			if ( width.tablet === width.desktop ) {
				delete width.tablet;
			}
			return { lengths: () => width };
		} ),
		gap.desktop ?? '0'
	);
	const equal = `${ Math.round( 10000 / columns.length ) / 100 }%`;
	const plain = widths.every(
		( width ) =>
			width &&
			Object.keys( width ).join() === 'desktop' &&
			width.desktop === equal
	);
	// Gleiche Breiten brauchen keine Angabe, solange nichts sie verschiebt.
	const padded = columns.some( ( column ) =>
		column.sides( 'spacing.padding.values' )
			? Object.values( column.sides( 'spacing.padding.values' ) ).some(
					( { left = '0', right = '0' } ) =>
						left !== '0' || right !== '0'
				)
			: false
	);
	const attributes = {
		...surface( block ),
		...common( block, { noTheme: true } ),
		align,
		gap: between,
		rowGap,
		contentWidth: align === 'full' && {
			desktop: CONTENT_WIDTHS.content,
		},
		verticalAlign: block.choice( 'columnPosition', ALIGN ),
		perRow,
		wrap,
		gapMode: plain && ! padded ? gapMode : 'include',
	};
	attributes.contentWidth ||= undefined;
	const inner = columns.map( ( column, i ) =>
		convertColumn( column, context, {
			width: plain && ! padded ? undefined : widths[ i ],
		} )
	);
	return { name: 'cf65/columns', attributes, inner };
}

// * Innenabstand einer Spalte: gemeinsam oder pro Seite.
function columnPadding( block ) {
	const padding = block.sides( 'spacing.padding.values' );
	return padding ? sideValues( block, padding, 'padding' ) : {};
}

function convertColumn( block, context, { width } ) {
	const { minHeight, ...outer } = common( block );
	const { styleBackgroundColor, styleBackgroundColorHover, ...area } = {
		...border( block ).attributes,
		...background( block ),
		...shadows( block ),
	};
	flexItem( block );
	// Eine klebende Spalte darf nicht so hoch wie die Reihe sein.
	const sticky = Object.values( outer.stylePosition ?? {} ).includes(
		'sticky'
	);
	return finish(
		block,
		'cf65/column',
		{
			...area,
			...outer,
			...columnPadding( block ),
			...layout( block ),
			minHeight,
			backgroundColor: styleBackgroundColor,
			backgroundColorHover: styleBackgroundColorHover,
			width,
			order: block.each( 'order', ORDER ),
			alignSelf: sticky ? { desktop: 'flex-start' } : undefined,
		},
		children( block.inner, context ),
		context
	);
}

/**
 * Container: eine Box. Der Inhalt liegt in einer einzelnen Spalte, damit er
 * nebeneinander oder untereinander stehen kann.
 *
 * @param {GreenshiftReader} block   Container.
 * @param {Object}           context Umgebung.
 * @return {Object} Knoten.
 */
function convertContainer( block, context ) {
	const overlay = new GreenshiftReader( {
		blockName: block.name,
		attrs: { overlay: block.attrs.overlay, border: block.attrs.border },
		innerBlocks: [],
	} );
	block.used.add( 'overlay' );
	const image = picture( overlay, 'overlay' );
	const inner = new GreenshiftReader( {
		blockName: block.name,
		attrs: {
			flexbox: block.attrs.flexbox,
			spacing: { padding: block.attrs.spacing?.padding },
		},
		innerBlocks: [],
	} );
	block.used.add( 'flexbox' );
	block.used.add( 'spacing.padding' );
	flexItem( block );
	const column = {
		...columnPadding( inner ),
		...layout( inner ),
	};
	if ( image ) {
		Object.assign( column, image, border( overlay ).attributes );
		Object.keys( column )
			.filter( ( key ) => /^styleBorder(?!Radius)/.test( key ) )
			.forEach( ( key ) => delete column[ key ] );
		for ( const device of DEVICES ) {
			Object.entries( overlay.rules[ device ] ).forEach(
				( [ selector, rules ] ) =>
					Object.entries( rules ).forEach( ( [ property, value ] ) =>
						inner.css( selector, property, value, device )
					)
			);
		}
	}
	const align = [ 'wide', 'full' ].find(
		( value ) => value === block.attrs.align
	);
	block.cssEach( '&', 'order', block.each( 'order', ORDER ) );
	return {
		name: 'cf65/columns',
		attributes: {
			...border( block ).attributes,
			...background( block ),
			...shadows( block ),
			...common( block, { noTheme: ! context.root } ),
			align,
			gap: ZERO,
		},
		inner: [
			finish(
				inner,
				'cf65/column',
				column,
				children( block.inner, context ),
				context
			),
		],
	};
}

/* ---------------------------------------------------------------- Inhalt */

function convertText( block, context ) {
	const { root } = block;
	const tag = root?.tagName.toLowerCase() ?? 'div';
	const level = /^h[1-6]$/.test( tag ) ? Number( tag[ 1 ] ) : undefined;
	[ 'textContent', 'headingContent', 'headingTag', 'textTag' ].forEach(
		( key ) => block.get( key )
	);
	return {
		name: level ? 'cf65/heading' : 'cf65/text',
		attributes: {
			...surface( block ),
			// Im Original meist ein `div`, ohne Ränder des Themes.
			...common( block, {
				noTheme: ! level && tag !== 'p' && ! context.root,
			} ),
			content: root?.innerHTML.trim() ?? '',
			level,
			textAlign: block.choice( 'typography.alignment', {
				...TEXT_ALIGN,
				justify: 'justify',
			} ),
			...typography( block ),
		},
		inner: [],
	};
}

/**
 * SVG in einer Farbe: Eigene Icons nehmen die Farbe der Einstellung an.
 *
 * @param {Element|null} svg Element.
 * @return {string|undefined} Markup.
 */
function plainSvg( svg ) {
	if ( ! svg ) {
		return undefined;
	}
	const copy = svg.cloneNode( true );
	[ 'style', 'class', 'width', 'height' ].forEach( ( name ) =>
		copy.removeAttribute( name )
	);
	copy.querySelectorAll( '*' ).forEach( ( node ) => {
		const fill =
			/fill\s*:\s*([^;]+)/.exec( node.getAttribute( 'style' ) ?? '' ) ??
			[];
		const own = ( fill[ 1 ] ?? node.getAttribute( 'fill' ) ?? '' ).trim();
		if ( own && own !== 'none' ) {
			node.removeAttribute( 'fill' );
			node.removeAttribute( 'style' );
		}
	} );
	return copy.outerHTML;
}

/**
 * Icon eines Blocks: Name, Grösse und Farben.
 *
 * @param {GreenshiftReader} block   Block.
 * @param {string}           path    Pfad der Angaben.
 * @param {Element|null}     svg     Gespeichertes SVG.
 * @param {Object}           context Umgebung.
 * @return {{icon?: string, size?: Object, height?: Object, color?: string, hover?: string}} Werte.
 */
function readIcon( block, path, svg, context ) {
	[ 'icon', 'type' ].forEach( ( key ) => block.get( `${ path }.${ key }` ) );
	const markup = plainSvg( svg );
	// 0 heisst „nicht gesetzt“.
	const [ width, height ] = [ 'iconSize', 'iconSizeY' ].map( ( key ) =>
		block.each( `${ path }.${ key }`, ( value ) =>
			parseFloat( value ) === 0 ? undefined : size( value )
		)
	);
	block.used.add( `${ path }.iconSizeY` );
	return {
		icon: markup && context.icons( markup ),
		size: width && isLengths( width ) ? width : undefined,
		auto: Object.values( width ?? {} ).includes( 'auto' ),
		height:
			height && JSON.stringify( height ) !== JSON.stringify( width )
				? height
				: undefined,
		color: block.color( `${ path }.fill` ),
		hover: block.color( `${ path }.fillhover` ),
	};
}

/** Längere Pfade nimmt die Icon-Bibliothek nicht an (`IconLibrary::VALUE`). */
const MAX_PATH = 19000;

/**
 * Illustration statt Icon: Die Bilddatei, aus der Greenshift das SVG hat.
 *
 * @param {GreenshiftReader} block   Icon.
 * @param {Object}           context Umgebung.
 * @return {Object|null} Knoten.
 */
function convertDrawing( block, context ) {
	const image = block.get( 'iconBox_icon.icon' )?.image;
	if ( ! image?.url ) {
		return null;
	}
	const sizes = [ 'iconSize', 'iconSizeY' ].map( ( key ) =>
		block.lengths( `iconBox_icon.${ key }` )
	);
	block.get( 'iconBox_icon.type' );
	return {
		name: 'cf65/image',
		attributes: {
			...common( block, { noTheme: ! context.root } ),
			id: Number( image.id ) || undefined,
			url: image.url,
			alt: '',
			imageWidth: sizes[ 0 ],
			imageHeight: sizes[ 1 ],
			objectFit: 'contain',
			textAlign: block.choice( 'shapeJustify', FLEX_TEXT ) ?? {
				desktop: 'center',
			},
		},
		inner: [],
	};
}

function convertIcon( block, context ) {
	const svg = block.find( 'svg' );
	const paths = [ ...( svg?.querySelectorAll( 'path' ) ?? [] ) ];
	if (
		paths.some( ( path ) => path.getAttribute( 'd' )?.length > MAX_PATH )
	) {
		return convertDrawing( block, context );
	}
	const found = readIcon( block, 'iconBox_icon', svg, context );
	if ( ! found.icon ) {
		return null;
	}
	const attributes = {
		...common( block, { noTheme: ! context.root } ),
		icon: found.icon,
		color: found.color,
		colorHover: found.hover,
		textAlign: block.each(
			'shapeJustify',
			( value ) => FLEX_TEXT[ value ]
		),
	};
	const listed = block.attrs.shapeJustify;
	block.used.add( 'shapeJustify' );
	if ( ! listed?.length ) {
		attributes.textAlign = { desktop: 'center' };
	}
	const type = block.get( 'type' );
	const tint = block.color( 'background.color' );
	const tintHover = block.color( 'background.hoverColor' );
	if ( type === 'boxed' ) {
		Object.assign( attributes, {
			shapeColor: tint,
			shapeColorHover: tintHover,
			...axisValues(
				block,
				block.sides( 'spacing.padding.values' ),
				'shapePadding'
			),
			...border( block ).attributes,
		} );
		attributes.shapePadding ??= '20px';
		attributes.shapeRadius = attributes.styleBorderRadius ?? '50%';
		for ( const key of Object.keys( attributes ) ) {
			if ( key.startsWith( 'styleBorder' ) ) {
				delete attributes[ key ];
			}
		}
	}

	const box = ( svg.getAttribute( 'viewBox' ) ?? '' )
		.split( /[\s,]+/ )
		.map( Number );
	if ( found.auto || found.height ) {
		// Nicht quadratisch: Breite und Höhe einzeln.
		const target = '.cf65-icon-slot .cf65-icon';
		const ratio = box[ 2 ] / box[ 3 ];
		const width = found.auto
			? Object.fromEntries(
					Object.entries(
						found.height ?? { desktop: `${ box[ 3 ] || 24 }px` }
					).map( ( [ device, value ] ) => [
						device,
						length( parseFloat( value ) * ( ratio || 1 ) ),
					] )
				)
			: found.size;
		block.cssEach( target, 'width', width );
		block.cssEach(
			target,
			'height',
			found.height ?? { desktop: `${ box[ 3 ] || 24 }px` }
		);
		attributes.size = width && isLengths( width ) ? width : undefined;
	} else {
		attributes.size = found.size ?? { desktop: '60px' };
	}
	for ( const axis of [ 'X', 'Y' ] ) {
		if ( block.get( `iconBox_icon.rotate${ axis }` ) ) {
			block.css(
				'.cf65-icon-slot .cf65-icon',
				'transform',
				`rotate${ axis }(180deg)`
			);
		}
	}
	const gap = block.sides( 'iconSpacing.margin.values' );
	if ( gap ) {
		for ( const side of SIDES ) {
			block.cssEach(
				'.cf65-icon-slot',
				`margin-${ side }`,
				responsive(
					Object.fromEntries(
						DEVICES.map( ( device ) => [
							device,
							gap[ device ]?.[ side ],
						] )
					)
				)
			);
		}
	}
	return { name: 'cf65/icon', attributes, inner: [] };
}

/** Buttons ohne eigene Angaben sehen in Greenshift aus wie im Theme. */
const BLOCKSY_BUTTON = {
	backgroundColor: 'var(--theme-button-background-initial-color)',
	backgroundColorHover: 'var(--theme-button-background-hover-color)',
	textColor: 'var(--theme-button-text-initial-color)',
	textColorHover: 'var(--theme-button-text-hover-color)',
	fontSize: { desktop: '15px' },
	fontWeight: '500',
	borderRadius: '3px',
};

function convertButton( block, context ) {
	const link = block.find( 'a, button' );
	if ( ! link ) {
		return null;
	}
	const label =
		block.find( '.gspb-buttonbox-title' ) ??
		block.find( '.gspb-buttonbox-text' );
	[ 'buttonContent', 'buttonLink', 'linkNewWindow', 'linkTarget' ].forEach(
		( key ) => block.get( key )
	);
	const hasIcon = block.get( 'enableIcon' ) === true;
	const shape = border( block ).attributes;
	const fill = background( block );
	const shade = shadows( block );
	const heights = block.get( 'blockWidth.minHeight' );
	const heightFree = [ 'initial', 'auto' ].includes( heights?.[ 0 ] );
	const outer = common( block, { noTheme: ! context.root, width: false } );
	delete outer.minHeight;
	const padding = block.sides( 'spacing.padding.values' );
	const attributes = {
		...outer,
		content:
			block.get( 'disableText' ) === true
				? ''
				: ( label?.innerHTML.trim() ?? '' ),
		url: link.getAttribute( 'href' ) ?? undefined,
		opensInNewTab: link.getAttribute( 'target' ) === '_blank' || undefined,
		textAlign: block.choice( 'alignH', FLEX_TEXT ),
		// Die Breite gilt dem Link, nicht dem Block darum.
		width:
			block.get( 'blockWidth.widthType' ) === 'custom'
				? block.lengths( 'blockWidth.customWidth.value' )
				: undefined,
		...axisValues( block, padding, 'padding', '.cf65-button__link' ),
		backgroundColor: fill.styleBackgroundColor,
		backgroundColorHover: fill.styleBackgroundColorHover,
		backgroundColor2: fill.styleBackgroundColor2,
		backgroundAngle: fill.styleBackgroundAngle,
		shadow: shade.styleShadow,
		shadowHover: shade.styleShadowHover,
		...Object.fromEntries(
			Object.entries( shape ).map( ( [ key, value ] ) => [
				`border${ key.slice( 'styleBorder'.length ) }`,
				key === 'styleBorderWidth' ? { desktop: value } : value,
			] )
		),
	};
	const { lineHeight, textDecoration, ...type } = typography( block );
	void textDecoration;
	block.cssEach( '.cf65-button__link', 'line-height', lineHeight );
	Object.assign( attributes, type );
	if ( context.blocksy ) {
		for ( const [ key, value ] of Object.entries( BLOCKSY_BUTTON ) ) {
			attributes[ key ] ??= value;
		}
		if ( ! padding ) {
			attributes.paddingBlock = { desktop: '5px' };
			attributes.paddingInline = { desktop: '20px' };
		}
		if ( ! heightFree ) {
			block.css(
				'.cf65-button__link',
				'min-height',
				'var(--theme-button-min-height, 40px)'
			);
			block.css( '.cf65-button__link', 'box-sizing', 'border-box' );
			block.css( '.cf65-button__link', 'display', 'inline-flex' );
			block.css( '.cf65-button__link', 'align-items', 'center' );
			block.css( '.cf65-button__link', 'justify-content', 'center' );
		}
	}
	if ( hasIcon ) {
		const svg = block.find( '.gspb-buttonbox-icon svg' );
		const found = readIcon( block, 'iconBox_icon', svg, context );
		const right = block.get( 'iconRight' ) === true;
		const space = block.sides( 'iconSpacing.margin.values' );
		Object.assign( attributes, {
			icon: found.icon,
			iconSize: {
				desktop: length( svg?.getAttribute( 'width' ) ) ?? '15px',
				...found.size,
			},
			iconPosition: right ? 'row-reverse' : undefined,
			iconGap:
				space?.desktop?.[ right ? 'left' : 'right' ] ??
				( right ? '13px' : '10px' ),
			iconColor: found.color === 'currentcolor' ? undefined : found.color,
			iconColorHover: found.hover,
		} );
	} else {
		[ 'iconBox_icon', 'iconRight', 'iconSpacing' ].forEach( ( key ) =>
			block.used.add( key )
		);
	}
	return { name: 'cf65/button', attributes, inner: [] };
}

function convertImage( block, context ) {
	const img = block.find( 'img' );
	const url = block.get( 'mediaurl' ) ?? img?.getAttribute( 'src' );
	if ( ! url ) {
		return null;
	}
	block.get( 'alt' );
	const units = block.get( 'widthUnit' ) ?? [];
	// Breite und Höhe gelten nur auf Geräten mit „custom“.
	const sizeOf = ( kind, number, unit ) => {
		const modes = block.get( kind ) ?? [];
		const values = block.get( number ) ?? [];
		return responsive(
			Object.fromEntries(
				[ 0, 1, 3 ].map( ( index, i ) => {
					const at = ( list ) =>
						isEmpty( list[ index ] ) && index === 3
							? list[ 2 ]
							: list[ index ];
					const mode = at( modes );
					const value = at( values );
					return [
						DEVICES[ i ],
						( mode === 'custom' || ( ! mode && i > 0 ) ) &&
						! isEmpty( value )
							? length( value, unit[ index ] || 'px' )
							: undefined,
					];
				} )
			)
		);
	};
	const shape = border( block ).attributes;
	const { styleBorderRadius, ...frame } = shape;
	const padding = block.sides( 'spacing.padding.values' );
	const link = block.find( 'a' );
	const attributes = {
		...common( block, { noTheme: ! context.root } ),
		...axisValues( block, padding, 'stylePadding' ),
		id: Number( block.attrs.mediaid ) || undefined,
		url,
		alt: img?.getAttribute( 'alt' ) ?? '',
		width: Number( block.attrs.originalWidth ) || undefined,
		height: Number( block.attrs.originalHeight ) || undefined,
		imageWidth: sizeOf( 'width', 'customWidth', units ),
		imageHeight: sizeOf(
			'height',
			'customHeight',
			block.get( 'heightUnit' ) ?? []
		),
		borderRadius: styleBorderRadius,
		textAlign: block.choice( 'align', TEXT_ALIGN ),
		objectFit: block.each( 'scale', String )?.desktop,
		linkUrl: link?.getAttribute( 'href' ) ?? undefined,
		linkNewTab: link?.getAttribute( 'target' ) === '_blank' || undefined,
	};
	const focus = block.each( 'positionImage', place );
	if ( focus ) {
		[ 'X', 'Y' ].forEach( ( axis, i ) => {
			attributes[ `focal${ axis }` ] = Object.fromEntries(
				Object.entries( focus ).map( ( [ device, value ] ) => [
					device,
					value[ i ],
				] )
			);
		} );
	}
	// Der Rahmen gehört zum Bild, nicht zum Block.
	if ( frame.styleBorderStyle ) {
		const { styleBorderStyle: style, styleBorderColor: tint } = frame;
		if ( frame.styleBorderWidth ) {
			block.css(
				'img',
				'border',
				`${ frame.styleBorderWidth } ${ style } ${
					tint ?? 'currentcolor'
				}`
			);
			block.css( 'img', 'box-sizing', 'border-box' );
		} else {
			Object.assign( attributes, frame );
		}
	}
	return { name: 'cf65/image', attributes, inner: [] };
}

function convertCounter( block ) {
	const end = block.get( 'end' );
	if ( isEmpty( end ) ) {
		return null;
	}
	const { fontSize, textColor, ...style } = typography(
		block,
		'typographyValue'
	);
	const duration = Number( block.get( 'duration' ) ?? 2 );
	const align = block.choice( 'alignNew', FLEX_TEXT ) ?? {
		desktop: 'center',
	};
	const height = block.lengths( 'height' );
	// Mindestbreite der Zahl; die Spalte darum ist immer breiter.
	block.get( 'width' );
	const number = {
		name: 'cf65/count-up',
		attributes: compact( {
			styleMarginTop: ZERO,
			styleMarginBottom: ZERO,
			number: `${ block.get( 'prefix' ) ?? '' }${ end }${
				block.get( 'postfix' ) ?? ''
			}`,
			start: Number( block.get( 'start' ) ?? 0 ),
			duration,
			numberSize: fontSize ?? { desktop: '80px' },
			numberColor: block.color( 'textColor' ) ?? textColor,
			textAlign: align,
			...style,
			lineHeight: style.lineHeight ?? { desktop: '1' },
		} ),
		inner: [],
	};
	block.get( 'numspace' );
	const label = block.get( 'label' );
	if ( ! label ) {
		block.get( 'labelalignNew' );
		const outer = common( block );
		Object.assign( number.attributes, compact( outer ) );
		if ( height ) {
			block.cssEach( '&', 'height', height );
			block.css( '&', 'display', 'flex' );
			block.css( '&', 'flex-direction', 'column' );
			block.css( '&', 'justify-content', 'center' );
		}
		return number;
	}
	const labelAlign = block.choice( 'labelalignNew', FLEX_TEXT );
	return {
		name: 'cf65/columns',
		attributes: { gap: ZERO, ...common( block ) },
		inner: [
			{
				name: 'cf65/column',
				attributes: {},
				inner: [
					number,
					{
						name: 'cf65/text',
						attributes: compact( {
							content: String( label ),
							styleMarginTop: length(
								block.attrs.numspace?.[ 0 ] ?? 10
							) && {
								desktop: length(
									block.attrs.numspace?.[ 0 ] ?? 10
								),
							},
							styleMarginBottom: ZERO,
							fontSize: { desktop: '16px' },
							lineHeight: { desktop: '1' },
							textAlign: labelAlign ?? align,
							textColor: block.color( 'labelColor' ),
						} ),
						inner: [],
					},
				],
			},
		],
	};
}

function convertVideo( block, context ) {
	const url = block.get( 'src' );
	if ( ! /^https?:/.test( url ?? '' ) ) {
		return null;
	}
	const image = block.get( 'overlayImage' );
	[
		'isOverlay',
		'overlayIcon',
		'overlayLightbox',
		'customPlayIcon',
		'bgColor',
	].forEach( ( key ) => block.get( key ) );
	const units = block.get( 'widthUnit' ) ?? [];
	const at = ( key, unit ) => {
		const list = block.get( key ) ?? [];
		return responsive(
			Object.fromEntries(
				[ 0, 1, 3 ].map( ( index, i ) => [
					DEVICES[ i ],
					isEmpty( list[ index ] )
						? undefined
						: length( list[ index ], unit[ index ] || 'px' ),
				] )
			)
		);
	};
	// Kreis und Dreieck in einem SVG: Der Kreis wird zur Fläche des Knopfs.
	const sign = block.find( 'svg .ct-play-indicator' );
	let sunken;
	let drawing =
		[ ...( block.root?.querySelectorAll( 'svg' ) ?? [] ) ].pop() ?? null;
	if ( sign ) {
		const css = String( block.get( 'responsive.customcss' ) ?? '' );
		const rule = /\.ct-play-indicator\s*\{[^}]*?fill:\s*([^;!}]+)/.exec(
			css
		);
		sunken = color(
			( rule?.[ 1 ] ?? sign.getAttribute( 'fill' ) ?? '#000' ).trim()
		);
		block.attrs.responsive = {
			...block.attrs.responsive,
			customcss: undefined,
		};
		drawing = sign.closest( 'svg' ).cloneNode( true );
		drawing
			.querySelectorAll( 'path:not(.ct-play-indicator)' )
			.forEach( ( path ) => path.remove() );
	}
	const found = readIcon( block, 'video_icon', drawing, context );
	const shape = border( block ).attributes;
	const opacity = block.get( 'overlayOpacity' );
	const height = at( 'height', [] );
	return {
		name: 'cf65/video-popup',
		attributes: {
			...common( block, { noTheme: ! context.root } ),
			videoUrl: url,
			imageUrl: image,
			imageId: Number( block.attrs.overlayImageId ) || undefined,
			buttonOnly: image ? undefined : true,
			previewWidth: at( 'width', units ),
			previewHeight: height,
			previewRatio: height ? undefined : { desktop: '16/9' },
			objectFit: block.get( 'objfit' ),
			textAlign: block.choice( 'align', TEXT_ALIGN ),
			...Object.fromEntries(
				Object.entries( shape ).map( ( [ key, value ] ) => [
					key.startsWith( 'styleBorderRadius' )
						? `borderRadius${ key.slice(
								'styleBorderRadius'.length
							) }`
						: `previewB${ key.slice( 'styleB'.length ) }`,
					value,
				] )
			),
			overlayColor:
				opacity === undefined
					? undefined
					: ( block.color( 'overlayColor' ) ?? '#000000' ),
			overlayOpacity:
				opacity === undefined ? undefined : String( opacity ),
			icon: found.icon,
			iconSize: found.size,
			playSizeResponsive: found.size,
			playColor: sunken ?? found.color,
			playBackground: sunken ? found.color : 'transparent',
		},
		inner: [],
	};
}

function convertIconList( block, context ) {
	const items = block.get( 'iconsList' );
	if ( ! Array.isArray( items ) || ! items.length ) {
		return null;
	}
	const rows = [
		...( block.root?.querySelectorAll( '.gspb_iconsList__item' ) ?? [] ),
	];
	if ( rows.length !== items.length ) {
		return null;
	}
	const names = rows.map( ( row ) => {
		const markup = plainSvg( row.querySelector( 'svg' ) );
		return markup && context.icons( markup );
	} );
	const one = new GreenshiftReader( {
		blockName: block.name,
		attrs: items[ 0 ].icon ?? {},
	} );
	const space = block.sides( 'icon_spacing.margin.values' );
	block.get( 'flexcolumns' );
	block.get( 'flexbox.type' );
	block.get( 'flexbox.columngapUnit' );
	const columns = block.each( 'flexbox.gridcolumns', String );
	const typed = typography( block );
	const rowGap = block.lengths( 'flexbox.rowgap' );
	const below = block.lengths( 'spacingList.margin.values.bottom' );
	const outer = common( block, { noTheme: ! context.root } );
	if ( below ) {
		// Auch der letzte Eintrag hat seinen Abstand nach unten. In einer
		// einfachen Liste fällt er mit dem der Liste zusammen.
		const own = outer.styleMarginBottom;
		const join = columns
			? add
			: ( a, b ) => ( parseFloat( a ) >= parseFloat( b ) ? a : b );
		outer.styleMarginBottom = Object.fromEntries(
			DEVICES.filter(
				( device ) => own?.[ device ] || below[ device ]
			).map( ( device ) => [
				device,
				join(
					inherited( own, device ) ?? '0',
					inherited( below, device ) ?? '0'
				),
			] )
		);
	}
	return {
		name: 'cf65/icon-list',
		attributes: {
			...surface( block ),
			...outer,
			stylePaddingInline: ZERO,
			...axisValues(
				block,
				block.sides( 'spacing.padding.values' ),
				'stylePadding'
			),
			icon: names[ 0 ],
			iconSize: one.lengths( 'iconSize' ) ?? { desktop: '18px' },
			iconColor: one.color( 'fill' ) ?? block.color( 'colorGlobal' ),
			iconGapResponsive: {
				desktop: length(
					15 + ( parseFloat( space?.desktop?.right ) || 0 )
				),
				...( space?.tablet?.right && {
					tablet: length(
						15 + ( parseFloat( space.tablet.right ) || 0 )
					),
				} ),
			},
			alignItems: { desktop: 'center' },
			justify: block.choice( 'direction', {
				left: 'flex-start',
				center: 'center',
				right: 'flex-end',
			} ),
			gap: rowGap ?? below ?? ZERO,
			columns,
			columnGap:
				block.lengths( 'flexbox.columngap' ) ??
				( columns ? ZERO : undefined ),
			...typed,
		},
		inner: items.map( ( item, i ) => ( {
			name: 'cf65/icon-list-item',
			attributes: compact( {
				content:
					rows[ i ]
						.querySelector( '.gspb_iconsList__item__text' )
						?.innerHTML.trim() ?? String( item.content ?? '' ),
				icon: names[ i ] === names[ 0 ] ? undefined : names[ i ],
			} ),
			inner: [],
		} ) ),
	};
}

function convertProgress( block, context ) {
	const value = Number( block.get( 'progress' ) );
	if ( ! Number.isFinite( value ) ) {
		return null;
	}
	const text = block.color( 'textColor' );
	const labelSize = block.lengths( 'fontsize' );
	// Greenshift: Zeilenhöhe = Schriftgrösse + 8px.
	const lineHeight =
		labelSize &&
		Object.fromEntries(
			Object.entries( labelSize ).map( ( [ device, fontSize ] ) => [
				device,
				String(
					Math.round( ( 1 + 8 / parseFloat( fontSize ) ) * 1000 ) /
						1000
				),
			] )
		);
	return {
		name: 'cf65/progress-bar',
		attributes: {
			...common( block, { noTheme: ! context.root } ),
			label: String( block.get( 'title' ) ?? '' ),
			value,
			animate: block.get( 'enableAnimation' ) === true,
			barHeight: block.lengths( 'progressheight' ) ?? { desktop: '10px' },
			barRadius: '8px',
			gap: ZERO,
			labelSize,
			labelLineHeight: lineHeight,
			valueSize: labelSize,
			valueLineHeight: lineHeight,
			textColor: text,
			fillColor: block.color( 'progressline' ),
			trackColor: block.color( 'progressbg' ),
		},
		inner: [],
	};
}

function convertAccordion( block, context ) {
	const items = block.inner.map( ( raw ) => new GreenshiftReader( raw ) );
	if (
		! items.length ||
		items.some( ( { name } ) => name !== `${ PREFIX }accordionitem` )
	) {
		return null;
	}
	const title = typography( block, 'tabTitle.typography' );
	const body = typography( block, 'tabContent.typography' );
	const sides = ( path ) => block.sides( path );
	const head = sides( 'titlespacing.padding.values' ) ?? {
		desktop: { top: '15px', right: '20px', bottom: '15px', left: '20px' },
	};
	const area = sides( 'contentspacing.padding.values' ) ?? {
		desktop: { top: '15px', right: '20px', bottom: '15px', left: '20px' },
	};
	for ( const [ device, values ] of Object.entries( head ) ) {
		for ( const [ side, value ] of Object.entries( values ) ) {
			block.css(
				'.cf65-accordion-item__summary',
				`padding-${ side }`,
				value,
				device
			);
		}
	}
	block.css(
		'.cf65-accordion-item__content',
		'background-color',
		block.color( 'tabContent.background.color' )
	);
	// Der Titel ist in Greenshift keine Überschrift des Themes.
	block.css( '.cf65-accordion-item__title', 'line-height', 'inherit' );
	const level = Number( block.find( '[aria-level]' )?.ariaLevel ) || 3;
	return {
		name: 'cf65/accordion',
		attributes: {
			...common( block, { noTheme: ! context.root } ),
			exclusive: block.get( 'togglefirst' ) === true || undefined,
			titleLevel: level >= 2 && level <= 6 ? level : 3,
			icon: 'plus',
			iconSize: { desktop: '20px' },
			dividerColor: 'transparent',
			gap: block.lengths( 'itemspacing.margin.values.bottom' ) ?? ZERO,
			titleSize: title.fontSize,
			titleWeight: title.fontWeight,
			titleColor: title.textColor,
			titleBackground: block.color( 'tabTitle.background.color' ),
			textColor: body.textColor,
			...sideValues( block, area, 'contentPadding', {
				target: '.cf65-accordion-item__content',
			} ),
		},
		inner: items.map( ( item ) =>
			finish(
				item,
				'cf65/accordion-item',
				{
					title: String( item.get( 'title' ) ?? '' ),
					open: item.get( 'open' ) === true || undefined,
				},
				children( item.inner, context ),
				context
			)
		),
	};
}

// * Form 11 ist eine gerade Linie.
function convertShape( block, context ) {
	if ( block.find( 'svg' )?.dataset.style !== '11' ) {
		return null;
	}
	block.get( 'shapeSeparator' );
	return {
		name: 'cf65/divider',
		attributes: {
			...common( block, { noTheme: ! context.root } ),
			thickness: '1px',
			color: block.color( 'stroke' ) ?? 'currentcolor',
			width: block.lengths( 'width' ) ?? { desktop: '100%' },
			align: { desktop: '0 auto 0 0' },
		},
		inner: [],
	};
}

function convertMap( block, context ) {
	const [ marker ] = block.get( 'markers' ) ?? [];
	const [ lat, lng ] = [ marker?.lat, marker?.lang ?? marker?.lng ].map(
		( value ) => ( isEmpty( value ) ? NaN : Number( value ) )
	);
	if ( ! ( Math.abs( lat ) <= 90 ) || ! ( Math.abs( lng ) <= 180 ) ) {
		return null;
	}
	const zoom = Number( block.get( 'zoomlevel' ) ?? 15 );
	return {
		name: 'cf65/map',
		attributes: {
			...border( block ).attributes,
			...common( block, { noTheme: ! context.root } ),
			lat,
			lng,
			zoom: Math.min( 19, Math.max( 1, Math.round( zoom ) || 15 ) ),
			height: block.lengths( 'mapheight' ) ?? { desktop: '400px' },
		},
		inner: [],
	};
}

const CONVERTERS = {
	row: convertRow,
	container: convertContainer,
	text: convertText,
	heading: convertText,
	iconbox: convertIcon,
	buttonbox: convertButton,
	image: convertImage,
	counter: convertCounter,
	video: convertVideo,
	iconlist: convertIconList,
	progressbar: convertProgress,
	accordion: convertAccordion,
	svgshape: convertShape,
	map: convertMap,
};

function children( list, context ) {
	return layers(
		list.map( ( raw ) => convertBlock( raw, { ...context, root: false } ) )
	);
}

/**
 * In Greenshift liegen Reihen und Container über frei platzierten Blöcken, die
 * davor stehen.
 *
 * @param {Object[]} nodes Knoten.
 * @return {Object[]} Knoten.
 */
function layers( nodes ) {
	if (
		nodes.some(
			( { attributes } ) =>
				attributes?.stylePosition?.desktop === 'absolute'
		)
	) {
		for ( const { name, attributes } of nodes ) {
			if ( name === 'cf65/columns' ) {
				attributes.stylePosition ??= { desktop: 'relative' };
			}
		}
	}
	return nodes;
}

/**
 * @param {Object} raw     Geparster Block.
 * @param {Object} context Umgebung.
 * @return {Object} Knoten.
 */
function convertBlock( raw, context ) {
	if ( ! raw.blockName?.startsWith( PREFIX ) ) {
		return raw.innerBlocks?.length
			? { raw, inner: children( raw.innerBlocks, context ) }
			: { raw };
	}
	const key = raw.blockName.slice( PREFIX.length );
	const block = new GreenshiftReader( raw );
	const node = Object.hasOwn( CONVERTERS, key )
		? CONVERTERS[ key ]( block, context )
		: null;
	if ( ! node ) {
		context.notes.push( { block: raw.blockName, type: 'unsupported' } );
		return { raw };
	}
	return finish( block, node.name, node.attributes, node.inner, context );
}

/**
 * Wandelt alle Greenshift-Blöcke einer Liste um.
 *
 * @param {Object[]}                blocks  Geparste Blöcke.
 * @param {(svg: string) => string} icons   Liefert den Icon-Namen zu einem SVG.
 * @param {string}                  [theme] Kürzel des Themes der Website.
 * @return {{nodes: Object[], notes: Object[]}} Knoten und Hinweise.
 */
export function convertGreenshift( blocks, icons, theme ) {
	const notes = [];
	const context = { notes, icons, blocksy: theme === 'blocksy', root: true };
	return {
		nodes: blocks.map( ( raw ) => convertBlock( raw, context ) ),
		notes,
	};
}
