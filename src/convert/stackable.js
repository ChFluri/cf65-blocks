/**
 * Stackable → cf65-Blöcke (reine Zuordnung, ohne Editor).
 *
 * Eingabe sind Blöcke aus `@wordpress/block-serialization-default-parser`,
 * nicht die geparsten Editor-Blöcke: So klappt die Umwandlung auch, wenn
 * Stackable nicht mehr aktiv ist. Ausgabe ist ein Baum aus Knoten:
 *
 * - `{ name, attributes, inner }`: neuer cf65-Block
 * - `{ raw, inner? }`: bleibt, wie er ist; mit `inner` sind seine
 *   Kindblöcke umgewandelt
 *
 * Stackable-Werte ohne cf65-Einstellung landen in „Eigenes CSS“ (`customCss`)
 * des Blocks. Was sich gar nicht übertragen lässt, steht in `notes`.
 *
 * Standardwerte von Stackable 3 (gelten ohne Attribut): Abstand unten 24px,
 * Rand jeder Spalte 12px (0 bei einer einzelnen), Innenabstand mit
 * Hintergrund 24px, im Container 32px; unter 768px sind es 16, 8, 16 und 24px.
 */
import Reader, { addSides, uniform } from './reader';
import { add, DEVICES, isEmpty, length, SIDES, isPlain } from './values';

export const PREFIX = 'stackable/';

const BLOCK_MARGIN = { desktop: '24px', mobile: '16px' };
const COLUMN_MARGIN = { desktop: '12px', mobile: '8px' };
const BACKGROUND_PADDING = { desktop: '24px', mobile: '16px' };
const CONTAINER_PADDING = { desktop: '32px', mobile: '24px' };

const TEXT_ALIGN = { left: 'left', center: 'center', right: 'right' };
const TEXT_ALIGN_ALL = { ...TEXT_ALIGN, justify: 'justify' };
const JUSTIFY = { left: 'flex-start', center: 'center', right: 'flex-end' };
const FLEX_ALIGN = Object.fromEntries(
	[ 'flex-start', 'center', 'flex-end', 'stretch' ].map( ( v ) => [ v, v ] )
);
const CONTENT_ALIGN = Object.fromEntries(
	[
		'flex-start',
		'center',
		'flex-end',
		'stretch',
		'space-between',
		'space-around',
		'space-evenly',
	].map( ( v ) => [ v, v ] )
);
const WEIGHTS = [ 100, 200, 300, 400, 500, 600, 700, 800, 900 ].map( String );
const TRANSFORM_HOVER = /^translate([XY])\((-?[0-9.]+(?:px|em|rem|%))\)$/;
const TRANSLATE = /translate([XY])\((-?[0-9.]+(?:px|em|rem|%))\)/g;
const BACKGROUND_POSITIONS = [
	'center center',
	'top center',
	'bottom center',
	'center left',
	'center right',
];
const CONTENT_WIDTHS = {
	content: 'var(--wp--style--global--content-size, 900px)',
	wide: 'var(--wp--style--global--wide-size, 1200px)',
};

/**
 * @typedef {Object} Context
 * @property {Object[]} notes    Hinweise für den Benutzer.
 * @property {Map}      icons    SVG → Icon-Name.
 * @property {Object}   [align]  Geerbte Textausrichtung.
 * @property {boolean}  [last]   Letzter Block im Elternblock (kein Abstand unten).
 * @property {boolean}  [linked] In einer Spalte, die als Ganzes verlinkt ist.
 * @property {boolean}  [flush]  Abstände regelt der Elternblock.
 */

// * Attribute ohne Wert weglassen.
const compact = ( attributes ) =>
	Object.fromEntries(
		Object.entries( attributes ).filter(
			( [ , value ] ) => value !== undefined
		)
	);

const nonEmpty = ( ...values ) =>
	values.find( ( value ) => ! isEmpty( value ) );

/**
 * Schriftstärke; Werte ausserhalb der Auswahl gehen in eigenes CSS.
 *
 * @param {Reader} block Block.
 * @return {string|undefined} Stärke.
 */
function fontWeight( block ) {
	const value = block.get( 'fontWeight' );
	const text = { normal: '400', bold: '700' }[ value ] ?? String( value );
	return value === undefined
		? undefined
		: block.clean(
				'fontWeight',
				WEIGHTS.find( ( w ) => w === text )
			);
}

/**
 * Versatz über Aussenabstände statt `position: relative`: In einer
 * verlinkten Spalte darf der Text die Klickfläche nicht begrenzen
 * (`position`, `translate` und `transform` täten das).
 *
 * @param {Reader} block      Block.
 * @param {Object} attributes Attribute mit den bisherigen Abständen (werden ergänzt).
 * @param {Object} offset     Versatz pro Gerät und Seite.
 */
function offsetByMargin( block, attributes, offset ) {
	const negate = ( value ) => {
		if ( ! value || value === '0' ) {
			return value;
		}
		return value.startsWith( '-' ) ? value.slice( 1 ) : `-${ value }`;
	};
	const current = { move: '0', top: '0', bottom: '0' };
	const result = { top: {}, bottom: {} };
	for ( const device of DEVICES ) {
		const sides = offset[ device ];
		const top = attributes.styleMarginTop?.[ device ];
		const bottom = attributes.styleMarginBottom?.[ device ];
		if ( ! sides && ! top && ! bottom ) {
			continue;
		}
		current.move = sides?.top ?? negate( sides?.bottom ) ?? current.move;
		current.top = top ?? current.top;
		current.bottom = bottom ?? current.bottom;
		result.top[ device ] = add( current.top, current.move );
		result.bottom[ device ] = add( current.bottom, negate( current.move ) );

		const shift = sides?.left ?? negate( sides?.right );
		block.css( '&', 'margin-left', shift, device );
		block.css( '&', 'margin-right', negate( shift ), device );
	}
	for ( const [ side, key ] of [
		[ 'top', 'styleMarginTop' ],
		[ 'bottom', 'styleMarginBottom' ],
	] ) {
		if ( Object.values( result[ side ] ).every( isPlain ) ) {
			attributes[ key ] = result[ side ];
		} else {
			// Verschiedene Einheiten: `calc()` geht nur als eigenes CSS.
			delete attributes[ key ];
			block.cssEach( '&', `margin-${ side }`, result[ side ] );
		}
	}
}

/**
 * Gemeinsame Einstellungen: Aussenabstand, Breite, Versatz, Sichtbarkeit,
 * Hover-Verschiebung, Klassen, Anker.
 *
 * @param {Reader}  block   Block.
 * @param {Context} context Umgebung.
 * @return {Object} Attribute.
 */
function common( block, context ) {
	const attributes = {
		className: block.className,
		anchor: block.anchor,
	};

	const margin = block.sides( 'blockMargin' ) ?? {};
	const theme =
		block.attrs.useThemeTextMargins === true &&
		! context.last &&
		! context.flush;
	for ( const side of SIDES ) {
		const values = Object.fromEntries(
			DEVICES.map( ( device ) => [ device, margin[ device ]?.[ side ] ] )
		);
		if ( side === 'bottom' && ! context.flush && ! theme ) {
			if ( values.desktop === undefined ) {
				values.desktop = context.last ? '0' : BLOCK_MARGIN.desktop;
				if ( ! context.last ) {
					values.mobile ??= values.tablet ?? BLOCK_MARGIN.mobile;
				}
			}
		}
		if ( side === 'top' && context.text && ! theme ) {
			values.desktop ??= '0';
		}
		if ( context.flush && ( side === 'top' || side === 'bottom' ) ) {
			// Icon mit Text, Popup, Button-Gruppe: Stackable setzt 0.
			continue;
		}
		const set = compact( values );
		if ( ! Object.keys( set ).length ) {
			continue;
		}
		if ( ( side === 'top' || side === 'bottom' ) && ! context.noMargin ) {
			attributes[
				side === 'top' ? 'styleMarginTop' : 'styleMarginBottom'
			] = set;
		} else if ( ! context.noMargin || block.attrs.blockMargin ) {
			block.cssEach( '&', `margin-${ side }`, set );
		}
	}

	const width = block.lengths( 'blockWidth' );
	if ( width ) {
		block.cssEach( '&', 'max-width', width );
		block.css( '&', 'width', '100%' );
	}
	const horizontal = block.get( 'blockHorizontalAlign' );
	if ( width || horizontal ) {
		const [ left, right ] = {
			center: [ 'auto', 'auto' ],
			'flex-end': [ 'auto', '0' ],
			'flex-start': [ '0', 'auto' ],
		}[ horizontal ] ?? [ undefined, undefined ];
		block.css( '&', 'margin-left', left && `${ left } !important` );
		block.css( '&', 'margin-right', right && `${ right } !important` );
	}

	const offset = block.sides( 'positionNum' );
	const position = block.get( 'position' );
	if ( offset && context.linked && ! context.noMargin ) {
		offsetByMargin( block, attributes, offset );
	} else if ( offset ) {
		block.css( '&', 'position', position ?? 'relative' );
		for ( const side of SIDES ) {
			for ( const device of DEVICES ) {
				block.css( '&', side, offset[ device ]?.[ side ], device );
			}
		}
	}
	const zIndex = block.get( 'zIndex' );
	if ( Number.isInteger( Number( zIndex ) ) && zIndex !== undefined ) {
		block.css( '&', 'position', 'relative' );
		block.css( '&', 'z-index', String( zIndex ) );
	}
	const overflow = block.get( 'overflow' );
	if ( [ 'visible', 'hidden', 'auto' ].includes( overflow ) ) {
		block.css( '&', 'overflow', overflow );
	}

	const opacity = block.get( 'opacity' );
	if ( opacity !== undefined && Number.isFinite( Number( opacity ) ) ) {
		attributes.styleOpacity = String( opacity );
	}

	const hide = DEVICES.filter( ( device ) =>
		block.get( `hide${ device[ 0 ].toUpperCase() }${ device.slice( 1 ) }` )
	);
	if ( hide.length ) {
		attributes.cf65Hide = hide;
	}

	const hover = block.get( 'transformHover' );
	const translate = TRANSFORM_HOVER.exec( hover ?? '' );
	if ( translate ) {
		attributes[ `styleTranslate${ translate[ 1 ] }Hover` ] = translate[ 2 ];
	} else {
		block.clean( 'transformHover', undefined );
	}

	if ( block.get( 'effectType' ) === 'entrance' ) {
		const motion = { type: 'entrance', preset: 'custom', opacity: 0 };
		const effect = String( block.get( 'effectEntrance' ) ?? '' );
		for ( const [ , axis, value ] of effect.matchAll( TRANSLATE ) ) {
			motion[ axis.toLowerCase() ] = value;
		}
		attributes.cf65Motion = motion;
	} else {
		block.clean( 'effectType', undefined );
	}
	return attributes;
}

/**
 * Rahmen, Radius, Schatten, Hintergrund und Farbschicht. Der Präfix ist
 * `block` (äusseres Element) oder `container`.
 *
 * @param {Reader}  block    Block.
 * @param {string}  prefix   Präfix der Attribute.
 * @param {boolean} active   Ob Stackable den Hintergrund ausgibt.
 * @param {boolean} [panels] Ob der cf65-Block diese Panels hat.
 * @return {Object} Attribute.
 */
function box( block, prefix, active, panels = true ) {
	const attributes = {};
	const put = ( key, property, value, simple = true ) => {
		if ( value === undefined ) {
			return;
		}
		if ( panels && simple ) {
			attributes[ key ] = value;
		} else {
			block.css( '&', property, value );
		}
	};

	const type = block.get( `${ prefix }BorderType` );
	const width = block.sides(
		`${ prefix }BorderWidth`,
		type && { desktop: '1px' }
	);
	const borderColor = block.color( `${ prefix }BorderColor` );
	const visible =
		type &&
		DEVICES.some( ( device ) =>
			SIDES.some(
				( side ) => ( width[ device ]?.[ side ] ?? '0' ) !== '0'
			)
		);
	if ( visible ) {
		const same = uniform( width );
		const simple = same && Object.keys( same ).length === 1;
		put( 'styleBorderStyle', 'border-style', type );
		put( 'styleBorderColor', 'border-color', borderColor );
		if ( simple ) {
			put( 'styleBorderWidth', 'border-width', same.desktop );
		} else {
			for ( const device of DEVICES ) {
				if ( width[ device ] ) {
					block.css(
						'&',
						'border-width',
						SIDES.map( ( s ) => width[ device ][ s ] ?? '0' ).join(
							' '
						),
						device
					);
				}
			}
		}
	}

	const { css, value } = radius( block, prefix );
	put( 'styleBorderRadius', 'border-radius', value ?? css, Boolean( value ) );
	if ( value ?? css ) {
		block.css( '&', 'overflow', 'hidden' );
	}

	const shadow = block.get( `${ prefix }Shadow` );
	if ( shadow !== 'none' ) {
		block.css( '&', 'box-shadow', shadow );
	}

	if ( ! active ) {
		// Ohne „Hintergrund“ gibt Stackable gespeicherte Farben nicht aus.
		[ 'BackgroundColor', 'BackgroundColorHover' ].forEach( ( key ) =>
			block.get( prefix + key )
		);
		return attributes;
	}

	const url = block.get( `${ prefix }BackgroundMediaUrl` );
	const background = block.color( `${ prefix }BackgroundColor` );
	put( 'styleBackgroundColor', 'background-color', background );
	const hover = block.color( `${ prefix }BackgroundColorHover` );
	if ( hover ) {
		block.css( '&', 'transition', 'background-color 0.12s' );
		block.css( '&:hover', 'background-color', hover );
	}
	const strength = block.get( `${ prefix }BackgroundTintStrength` );
	if ( url && panels ) {
		const id = Number( block.attrs[ `${ prefix }BackgroundMediaId` ] );
		attributes.styleBackgroundImage = {
			url,
			...( Number.isInteger( id ) && id > 0 ? { id } : {} ),
		};
		const position = block.get( `${ prefix }BackgroundPosition` );
		attributes.styleBackgroundPosition = 'center center';
		if ( position !== undefined ) {
			if ( BACKGROUND_POSITIONS.includes( position ) ) {
				attributes.styleBackgroundPosition = position;
			} else {
				block.clean( `${ prefix }BackgroundPosition`, undefined );
			}
		}
		attributes.styleBackgroundSize = 'cover';
		attributes.styleBackgroundRepeat =
			block.get( `${ prefix }BackgroundRepeat` ) ?? 'no-repeat';
		const opacity = Math.round( Number( strength ?? 5 ) ) / 10;
		const isSet = block.attrs[ `${ prefix }BackgroundTintStrength` ] !== 0;
		if ( background && opacity > 0 && isSet ) {
			attributes.styleOverlayColor = background;
			attributes.styleOverlayOpacity = String( Math.min( opacity, 1 ) );
		}
	} else if ( url ) {
		block.clean( `${ prefix }BackgroundMediaUrl`, undefined );
	}
	return attributes;
}

/**
 * Eckenradius: neue Form (vier Ecken) oder alte Form (Zahl).
 *
 * @param {Reader} block  Block.
 * @param {string} prefix Präfix der Attribute.
 * @return {{value?: string, css?: string}} Ein Wert oder vier als CSS.
 */
function radius( block, prefix ) {
	// Reihenfolge wie bei `border-radius`: oben links im Uhrzeigersinn. In
	// Stackable heisst top = oben links, right = oben rechts,
	// bottom = unten links, left = unten rechts.
	const corners = block.get( `${ prefix }BorderRadius2` );
	const old = length( block.get( `${ prefix }BorderRadius` ) );
	if ( ! corners ) {
		return { value: old };
	}
	const unit = block.unit( `${ prefix }BorderRadius2`, 'desktop', 'px' );
	const list = [ 'top', 'right', 'left', 'bottom' ].map(
		( corner ) => length( corners[ corner ], unit ) ?? '0'
	);
	return list.every( ( item ) => item === list[ 0 ] )
		? { value: list[ 0 ] }
		: { css: list.join( ' ' ) };
}

/**
 * Innenabstand über die Panels (oben/unten und links/rechts gleich) oder,
 * wenn die Seiten verschieden sind, als eigenes CSS.
 *
 * @param {Reader}           block   Block.
 * @param {Object|undefined} padding Seiten pro Gerät.
 * @return {Object} Attribute.
 */
function paddingPanels( block, padding ) {
	const attributes = {};
	for ( const [ key, sides ] of [
		[ 'stylePaddingBlock', [ 'top', 'bottom' ] ],
		[ 'stylePaddingInline', [ 'left', 'right' ] ],
	] ) {
		const same = uniform( padding, sides );
		if ( same ) {
			attributes[ key ] = same;
		} else if ( same === null ) {
			paddingCss( block, padding, sides );
		}
	}
	return attributes;
}

function paddingCss( block, padding, sides = SIDES ) {
	for ( const device of DEVICES ) {
		for ( const side of sides ) {
			block.css(
				'&',
				`padding-${ side }`,
				padding[ device ]?.[ side ],
				device
			);
		}
	}
}

/**
 * Kindblöcke umwandeln.
 *
 * @param {Object[]} list    Kindblöcke.
 * @param {Context}  context Umgebung.
 * @return {Object[]} Knoten.
 */
const children = ( list, context ) =>
	list.map( ( raw, index ) =>
		convertBlock( raw, { ...context, last: index === list.length - 1 } )
	);

// * Umgebung ohne Angaben, die nur für einen Block gelten.
const base = ( { notes, icons, align, linked } ) => ( {
	notes,
	icons,
	align,
	linked,
} );

/* ---------------------------------------------------------------- Spalten */

/**
 * Breiten der Spalten. Ergeben sie mehr als 100 %, brechen die Spalten um;
 * dafür brauchen Zeile und Spalten eigenes CSS.
 *
 * @param {Reader}   row     Zeile.
 * @param {Reader[]} columns Spalten.
 * @param {string}   gap     Abstand der Spalten.
 * @return {Object[]} Breite pro Spalte.
 */
function columnWidths( row, columns, gap ) {
	const widths = columns.map( ( column ) =>
		column.lengths( 'columnWidth', '%' )
	);
	const result = widths.map( ( width ) => ( { ...width } ) );
	const percent = ( value ) =>
		value?.endsWith( '%' ) ? parseFloat( value ) : undefined;
	let current = columns.map( () => undefined );
	for ( const device of DEVICES ) {
		current = widths.map( ( width, i ) =>
			device === 'mobile'
				? width?.mobile
				: ( width?.[ device ] ?? current[ i ] )
		);
		const total = current.reduce(
			( sum, value ) =>
				sum + ( percent( value ) ?? 100 / columns.length ),
			0
		);
		const wraps =
			device === 'mobile'
				? current.some( ( value ) => percent( value ) < 100 )
				: total > 101;
		if ( ! wraps ) {
			continue;
		}
		row.css( '&', 'flex-wrap', 'wrap', device );
		current.forEach( ( value, i ) => {
			const share = percent( value );
			if ( share && share < 100 && gap !== '0' ) {
				const part = Math.round( ( 1 - share / 100 ) * 1000 ) / 1000;
				const basis = `calc(${ value } - ${ gap } * ${ part })`;
				columns[ i ].css( '&', 'flex-basis', basis, device );
				columns[ i ].css( '&', 'max-width', basis, device );
			}
		} );
	}
	return result.map( ( width ) =>
		Object.keys( width ).length ? width : undefined
	);
}

function convertColumns( block, context ) {
	const columns = block.inner.map( ( raw ) => new Reader( raw ) );
	const foreign = columns.some(
		( column ) => column.name !== `${ PREFIX }column`
	);
	if ( foreign || ! columns.length ) {
		return null;
	}

	const single = columns.length === 1;
	const spacing = columns.map( ( column ) =>
		column.sides(
			'columnSpacing',
			single ? { desktop: '0' } : COLUMN_MARGIN
		)
	);
	// Hintergrund oder Rahmen der Spalte reichen bei Stackable bis an die
	// Nachbarspalte: Der Rand liegt innen. Sonst ist er der Spaltenabstand.
	const inside = columns.some(
		( { attrs }, i ) =>
			attrs.hasBackground ||
			! isEmpty( attrs.blockBorderType ) ||
			uniform( spacing[ i ] )?.desktop !==
				uniform( spacing[ 0 ] )?.desktop ||
			uniform( spacing[ i ] ) === null
	);
	const margin = inside ? { desktop: '0' } : uniform( spacing[ 0 ] );
	const own = block.lengths( 'columnGap' );
	const between = {};
	const gap = {};
	let [ edge, extra ] = [ '0', '0' ];
	for ( const device of DEVICES ) {
		edge = margin[ device ] ?? edge;
		extra = own?.[ device ] ?? extra;
		between[ device ] = edge === '0' ? '0' : add( edge, edge );
		if ( device === 'desktop' || margin[ device ] || own?.[ device ] ) {
			gap[ device ] = add( extra, between[ device ] );
		}
	}
	const rowGap = block.lengths( 'rowGap' );
	const widths = columnWidths( block, columns, gap.desktop );
	for ( const device of DEVICES ) {
		if ( rowGap?.[ device ] ) {
			block.css(
				'&',
				'row-gap',
				add( rowGap[ device ], between[ device ] ),
				device
			);
		}
	}

	const align = nonEmpty(
		[ 'wide', 'full' ].find( ( value ) => block.attrs.align === value ),
		/\balign(wide|full)\b/.exec( block.attrs.className ?? '' )?.[ 1 ]
	);

	let padding = block.sides(
		'blockPadding',
		block.attrs.hasBackground ? BACKGROUND_PADDING : undefined
	);
	// Breiter Abschnitt mit schmalerem Inhalt: über den Innenabstand.
	const inner = block.get( 'innerBlockContentAlign' );
	const limit =
		inner === 'alignfull' || ! align || ( align === 'wide' && inner )
			? undefined
			: CONTENT_WIDTHS[ inner === 'alignwide' ? 'wide' : 'content' ];
	if ( limit ) {
		const side = ( value ) =>
			`max(${ ! value || value === '0' ? '0px' : value }, calc((100% - ${ limit }) / 2))`;
		padding = padding ?? { desktop: {} };
		padding = Object.fromEntries(
			Object.entries( padding ).map( ( [ device, sides ] ) => [
				device,
				{
					...sides,
					left: side( sides.left ),
					right: side( sides.right ),
				},
			] )
		);
	}

	// Überlappt der Abschnitt den vorherigen, muss er darüber liegen.
	if ( /^-/.test( length( block.attrs.blockMargin?.top ) ?? '' ) ) {
		block.css( '&', 'position', 'relative' );
	}

	const minHeight = block.lengths( 'blockHeight' );
	const vertical = nonEmpty(
		block.choice( 'rowAlign', FLEX_ALIGN ),
		block.choice( 'blockVerticalAlign', FLEX_ALIGN )
	);
	block.cssEach(
		'&',
		'justify-content',
		block.choice( 'columnJustify', CONTENT_ALIGN )
	);

	const childContext = {
		...base( context ),
		align: block.choice( 'contentAlign', TEXT_ALIGN ) ?? context.align,
	};
	const attributes = {
		...common( block, context ),
		...box( block, 'block', block.attrs.hasBackground ),
		...paddingPanels( block, padding ),
		align,
		gap,
		minHeight,
		verticalAlign: vertical,
	};
	const nodes = columns.map( ( column, i ) =>
		convertColumn( column, childContext, {
			width: widths[ i ],
			spacing: inside ? spacing[ i ] : undefined,
		} )
	);
	return { name: 'cf65/columns', attributes, inner: nodes };
}

// * Hintergrund, Innenabstand und Inhalt einer Spalte.
function convertColumn( column, context, { width, spacing } = {} ) {
	const { attrs } = column;
	const container = Boolean( attrs.hasContainer );
	const outer = Boolean( attrs.hasBackground );

	let padding = column.sides(
		'blockPadding',
		outer ? BACKGROUND_PADDING : undefined
	);
	if ( container ) {
		padding = addSides(
			padding,
			column.sides( 'containerPadding', CONTAINER_PADDING )
		);
	}
	padding = addSides( padding, spacing );
	const same = uniform( padding );
	if ( same === null ) {
		paddingCss( column, padding );
	}

	const frame = {
		...( container ? box( column, 'container', true ) : {} ),
		...box( column, 'block', outer ),
	};
	const { styleBackgroundColor, ...rest } = frame;

	const vertical =
		column.choice( 'innerBlockAlign', CONTENT_ALIGN ) ??
		column.choice( 'innerBlockVerticalAlign', CONTENT_ALIGN );
	column.cssEach(
		'&',
		'align-self',
		column.choice( 'columnAlign', FLEX_ALIGN )
	);
	// Ausrichtung des Inhalts, wenn die Spalte höher ist als ihr Inhalt.
	const block = column.choice( 'blockVerticalAlign', FLEX_ALIGN );
	const horizontal = column.get( 'innerBlockOrientation' ) === 'horizontal';
	const gap = column.lengths( 'innerBlockColumnGap' );
	const justify = column.choice( 'innerBlockJustify', CONTENT_ALIGN );
	if ( horizontal ) {
		column.css( '&', 'display', 'flex' );
		column.css( '&', 'flex-flow', 'row wrap' );
		column.cssEach( '&', 'column-gap', gap ?? BLOCK_MARGIN );
		column.css( '&', 'justify-content', 'space-evenly' );
		column.cssEach( '&', 'align-items', vertical );
		column.cssEach( '&', 'justify-content', justify );
	} else if ( vertical || block ) {
		column.css( '&', 'display', 'flex' );
		column.css( '&', 'flex-direction', 'column' );
		column.cssEach( '&', 'justify-content', vertical ?? block );
		column.cssEach( '&', 'align-items', justify );
	}

	const align = column.choice( 'contentAlign', TEXT_ALIGN );
	const link = column.find(
		':scope > .stk-block-link, :scope > * > .stk-block-link'
	);
	const inner = children( column.inner, {
		...base( context ),
		linked: Boolean( link ),
		align: align ? { ...context.align, ...align } : context.align,
		flush: horizontal,
	} );
	if (
		column.inner.some( ( raw ) => ! raw.blockName.startsWith( PREFIX ) )
	) {
		// Fremde Blöcke haben die Ausrichtung nur geerbt.
		column.cssEach( '&', 'text-align', align ?? context.align );
	}
	if ( link ) {
		stretchLink( column, link, inner, context );
	}

	const attributes = {
		...common( column, {
			...base( context ),
			flush: true,
			noMargin: true,
		} ),
		...rest,
		backgroundColor: styleBackgroundColor,
		width,
		padding: same ?? undefined,
		minHeight: nonEmpty(
			column.lengths( 'containerHeight' ),
			column.lengths( 'blockHeight' )
		),
	};
	return finish( column, 'cf65/column', attributes, inner, context );
}

/**
 * Link über die ganze Spalte: cf65-Spalten haben keinen, darum bekommt die
 * erste Überschrift (sonst der erste Text) den Link, der per CSS die ganze
 * Spalte bedeckt.
 *
 * @param {Reader}   column  Spalte.
 * @param {Element}  link    Link-Element.
 * @param {Object[]} inner   Umgewandelter Inhalt.
 * @param {Context}  context Umgebung.
 */
function stretchLink( column, link, inner, context ) {
	const all = [];
	const collect = ( nodes ) =>
		nodes.forEach( ( node ) => {
			all.push( node );
			collect( node.inner ?? [] );
		} );
	collect( inner );
	const free = ( name ) =>
		all.find(
			( node ) =>
				node.name === name &&
				node.attributes.content &&
				! /<a[\s>]/i.test( node.attributes.content )
		);
	const target = free( 'cf65/heading' ) ?? free( 'cf65/text' );
	const href = link.getAttribute( 'href' );
	if ( ! href ) {
		return;
	}
	// Ein Button mit demselben Ziel macht den Link überflüssig.
	const path = ( url ) => url?.replace( /^.*(?=#)/, '' );
	const same = all.some(
		( node ) =>
			node.name === 'cf65/button' &&
			path( node.attributes.url ) === path( href )
	);
	if ( ! target && same ) {
		return;
	}
	if ( ! target ) {
		context.notes.push( { block: column.name, type: 'link', value: href } );
		return;
	}
	const anchor = link.ownerDocument.createElement( 'a' );
	anchor.setAttribute( 'href', href );
	if ( link.getAttribute( 'target' ) === '_blank' ) {
		anchor.setAttribute( 'target', '_blank' );
		anchor.setAttribute( 'rel', 'noopener' );
	}
	anchor.innerHTML = target.attributes.content;
	target.attributes.content = anchor.outerHTML;
	column.css( '&', 'position', 'relative' );
	column.css( 'a', 'color', 'inherit' );
	column.css( 'a', 'text-decoration', 'none' );
	column.css( 'a::after', 'content', '""' );
	column.css( 'a::after', 'position', 'absolute' );
	column.css( 'a::after', 'inset', '0' );
	column.css( 'a::after', 'z-index', '1' );
}

/* ----------------------------------------------------------------- Inhalt */

function convertText( block, context ) {
	const isHeading = block.name === `${ PREFIX }heading`;
	const element = block.find(
		'.stk-block-heading__text, .stk-block-text__text, .stk-block-subtitle__text'
	);
	const tag = element?.tagName.toLowerCase() ?? '';
	block.get( 'textTag' );
	block.get( 'text' );
	const level = /^h[1-6]$/.test( tag ) ? Number( tag[ 1 ] ) : undefined;
	const name = isHeading && level ? 'cf65/heading' : 'cf65/text';

	const selector = '&';
	const lineHeight = block.lengths( 'lineHeight', 'em' );
	block.cssEach( selector, 'line-height', lineHeight );
	block.cssEach(
		selector,
		'letter-spacing',
		block.lengths( 'letterSpacing' )
	);
	const transform = block.get( 'textTransform' );
	block.css(
		selector,
		'text-transform',
		block.clean(
			'textTransform',
			[ 'uppercase', 'lowercase', 'capitalize', 'none' ].find(
				( value ) => value === transform
			)
		)
	);
	// Bei einem einzelnen Text ohne Höhe wirkungslos.
	block.get( 'blockVerticalAlign' );

	const attributes = {
		...common( block, { ...context, text: true } ),
		...box( block, 'block', block.attrs.hasBackground ),
		...paddingPanels(
			block,
			block.sides(
				'blockPadding',
				block.attrs.hasBackground ? BACKGROUND_PADDING : undefined
			)
		),
		content: element?.innerHTML.trim() ?? '',
		level: name === 'cf65/heading' ? level : undefined,
		textAlign:
			block.choice( 'contentAlign', TEXT_ALIGN_ALL ) ?? context.align,
		fontSize: block.lengths( 'fontSize' ),
		fontWeight: fontWeight( block ),
		textColor: block.color( 'textColor1' ),
		textColorHover: block.color( 'textColor1Hover' ),
	};
	return { name, attributes, inner: [] };
}

function convertSubtitle( block, context ) {
	const node = convertText( block, context );
	return { ...node, name: 'cf65/subtitle' };
}

function convertButton( block, context ) {
	const link = block.find( 'a.stk-button, a.stk-link, button.stk-button' );
	const text = block.find( '.stk-button__inner-text' );
	const ghost = /\bis-style-ghost\b/.test( block.attrs.className ?? '' );
	const LINK = '.cf65-button__link';

	const background = block.color( 'buttonBackgroundColor' );
	const type =
		block.get( 'buttonBorderType' ) ?? ( ghost ? 'solid' : undefined );
	const border = block.sides( 'buttonBorderWidth', {
		desktop: ghost ? '2px' : '1px',
	} );
	const borderColor = block.color( 'buttonBorderColor' );
	if ( type && type !== 'none' ) {
		block.css( LINK, 'border-style', type );
		block.css(
			LINK,
			'border-width',
			SIDES.map( ( side ) => border.desktop[ side ] ).join( ' ' )
		);
		block.css(
			LINK,
			'border-color',
			borderColor ?? ( ghost ? background : undefined ) ?? 'currentcolor'
		);
	}
	block.css(
		`${ LINK }:hover`,
		'border-color',
		block.color( 'buttonBorderColorHover' )
	);

	const corners = radius( block, 'button' );
	block.css( LINK, 'border-radius', corners.css );

	const effect = block.get( 'buttonHoverEffect' );
	const lift = { lift: '-4px', 'lift-more': '-8px' }[ effect ];
	if ( lift ) {
		block.css( LINK, 'transition', 'all 0.12s' );
		block.css( `${ LINK }:hover`, 'translate', `0 ${ lift }` );
	} else if ( effect !== 'darken' ) {
		block.clean( 'buttonHoverEffect', undefined );
	}

	const padding = block.sides( 'buttonPadding' ) ?? {
		desktop: { top: '12px', right: '16px', bottom: '12px', left: '16px' },
	};
	const paddingBlock = uniform( padding, [ 'top', 'bottom' ] );
	const paddingInline = uniform( padding, [ 'left', 'right' ] );
	for ( const [ same, sides ] of [
		[ paddingBlock, [ 'top', 'bottom' ] ],
		[ paddingInline, [ 'left', 'right' ] ],
	] ) {
		if ( same === null ) {
			sides.forEach( ( side ) =>
				DEVICES.forEach( ( device ) =>
					block.css(
						LINK,
						`padding-${ side }`,
						padding[ device ]?.[ side ],
						device
					)
				)
			);
		}
	}
	block.get( 'blockPadding' );
	// Farben des Icons im Button: ohne Icon wirkungslos.
	const icon = block.get( 'icon' );
	block.get( 'iconColor1' );
	block.get( 'iconColor1Hover' );
	if ( icon ) {
		context.notes.push( { block: block.name, type: 'buttonIcon' } );
	}
	[ 'url', 'text', 'newTab', 'linkUrl' ].forEach( ( key ) =>
		block.get( key )
	);

	const attributes = {
		...common( block, context ),
		content: text?.innerHTML.trim() ?? '',
		url: link?.getAttribute( 'href' ) || undefined,
		opensInNewTab:
			link?.getAttribute( 'target' ) === '_blank' ? true : undefined,
		textAlign: context.inGroup
			? undefined
			: ( block.choice( 'contentAlign', TEXT_ALIGN ) ?? context.align ),
		fontSize: block.lengths( 'fontSize' ),
		fontWeight: fontWeight( block ),
		paddingBlock: paddingBlock ?? undefined,
		paddingInline: paddingInline ?? undefined,
		borderRadius: corners.value ?? ( corners.css ? undefined : '0' ),
		textColor:
			block.color( 'textColor1' ) ?? ( ghost ? background : undefined ),
		textColorHover: block.color( 'textColor1Hover' ),
		backgroundColor: ghost ? 'transparent' : ( background ?? '#008de4' ),
		backgroundColorHover: block.color( 'buttonBackgroundColorHover' ),
	};
	return { name: 'cf65/button', attributes, inner: [] };
}

function convertButtonGroup( block, context ) {
	const align = block.choice( 'contentAlign', TEXT_ALIGN ) ?? context.align;
	const gap = block.lengths( 'columnGap' ) ?? { desktop: '12px' };
	block.cssEach( '&', 'row-gap', block.lengths( 'rowGap' ) );
	const justify =
		align &&
		Object.fromEntries(
			Object.entries( align ).map( ( [ device, value ] ) => [
				device,
				JUSTIFY[ value ],
			] )
		);
	return {
		name: 'cf65/button-group',
		attributes: { ...common( block, context ), gap, justify },
		inner: children( block.inner, {
			...base( context ),
			flush: true,
			inGroup: true,
		} ),
	};
}

function convertImage( block, context ) {
	const image = block.find( 'img' );
	const url = nonEmpty(
		block.get( 'imageUrl' ),
		image?.getAttribute( 'src' ) ?? undefined
	);
	const id = Number( block.get( 'imageId' ) );
	const size = ( key ) => {
		const value = Number( block.attrs[ key ] );
		return Number.isInteger( value ) && value > 0 ? value : undefined;
	};
	const { attrs } = block;
	const padded = attrs.hasBackground;

	const height = block.lengths( 'imageHeight' );
	block.cssEach( 'img', 'height', height );
	const width = block.lengths( 'imageWidth', '%' );
	if ( height ) {
		block.css( 'img', 'object-fit', block.get( 'imageFit' ) ?? 'cover' );
	}
	const ownCorners = radius( block, 'image' );
	const frame = box( block, 'block', padded, false );
	const padding = block.sides(
		'blockPadding',
		padded ? BACKGROUND_PADDING : undefined
	);
	if ( padding ) {
		paddingCss( block, padding );
	}

	const zoom = Number( block.get( 'imageZoomHover' ) );
	if ( zoom > 0 && zoom !== 1 ) {
		block.css( '&', 'overflow', 'hidden' );
		block.css( 'img', 'transition', 'transform 0.3s' );
		block.css( '&:hover img', 'transform', `scale(${ zoom })` );
	}
	const overlay = block.color( 'imageOverlayColor' );
	const overlayOpacity = Number( block.get( 'imageOverlayOpacity' ) ?? 0.3 );
	if ( overlay ) {
		block.css( '&', 'position', 'relative' );
		block.css( '&::after', 'content', '""' );
		block.css( '&::after', 'position', 'absolute' );
		block.css( '&::after', 'inset', '0' );
		block.css( '&::after', 'pointer-events', 'none' );
		block.css( '&::after', 'background-color', overlay );
		block.css( '&::after', 'opacity', String( overlayOpacity ) );
	}
	const link = block.find( 'a[href]' );
	if ( link ) {
		context.notes.push( {
			block: block.name,
			type: 'link',
			value: link.getAttribute( 'href' ),
		} );
	}
	block.get( 'imageAlt' );

	return {
		name: 'cf65/image',
		attributes: {
			...common( block, context ),
			...frame,
			id: Number.isInteger( id ) && id > 0 ? id : undefined,
			url,
			alt: image?.getAttribute( 'alt' ) || undefined,
			caption: block.find( 'figcaption' )?.innerHTML.trim() || undefined,
			width: size( 'imageWidthAttribute' ),
			height: size( 'imageHeightAttribute' ),
			textAlign: block.choice( 'contentAlign', TEXT_ALIGN ) ??
				context.align ?? { desktop: 'center' },
			imageWidth: width,
			borderRadius: ownCorners.value,
		},
		inner: [],
	};
}

/**
 * @param {Reader}  block   Icon-Block.
 * @param {Context} context Umgebung.
 * @return {string|undefined} Icon-Name.
 */
function iconName( block, context ) {
	const stored = block.get( 'icon' );
	const svg =
		typeof stored === 'string' && stored.includes( '<svg' )
			? stored
			: block.find( '.stk--inner-svg > svg:last-of-type' )?.outerHTML;
	return svg ? context.icons( svg ) : undefined;
}

// * Fläche hinter einem Icon.
function iconShape( block ) {
	const shape = block.color( 'shapeColor1' );
	return {
		shapeColor: shape,
		shapePadding: length( block.get( 'shapePadding' ) ),
		shapeRadius: length( block.get( 'shapeBorderRadius' ), '%' ),
	};
}

function convertIcon( block, context ) {
	const link = block.find( 'a[href]' );
	if ( link ) {
		context.notes.push( {
			block: block.name,
			type: 'link',
			value: link.getAttribute( 'href' ),
		} );
	}
	return {
		name: 'cf65/icon',
		attributes: {
			...common( block, context ),
			icon: iconName( block, context ),
			textAlign:
				block.choice( 'contentAlign', TEXT_ALIGN ) ?? context.align,
			size: block.lengths( 'iconSize' ) ?? { desktop: '36px' },
			color: block.color( 'iconColor1' ) ?? '#a6a6a6',
			colorHover: block.color( 'iconColor1Hover' ),
			...iconShape( block ),
		},
		inner: [],
	};
}

function convertIconLabel( block, context ) {
	const [ icon, label ] = [ 'icon', 'heading' ].map( ( name ) => {
		const raw = block.inner.find(
			( inner ) => inner.blockName === PREFIX + name
		);
		return raw && new Reader( raw );
	} );
	if ( ! icon || ! label ) {
		return null;
	}
	const text = convertText( label, { ...base( context ), flush: true } );
	const gap = block.lengths( 'iconGap2' )?.desktop;
	const align = block.choice( 'contentAlign', TEXT_ALIGN ) ?? context.align;
	icon.get( 'contentAlign' );
	const {
		content,
		fontSize,
		textColor,
		fontWeight: weight,
	} = text.attributes;
	block.css( '&', 'font-weight', weight );
	const node = {
		name: 'cf65/icon-label',
		attributes: {
			...common( block, context ),
			icon: iconName( icon, context ),
			content,
			gap: gap ?? '16px',
			justify:
				align &&
				Object.fromEntries(
					Object.entries( align ).map( ( [ device, value ] ) => [
						device,
						JUSTIFY[ value ],
					] )
				),
			iconSize: icon.lengths( 'iconSize' ) ?? { desktop: '36px' },
			iconColor: icon.color( 'iconColor1' ) ?? '#a6a6a6',
			fontSize,
			textColor,
		},
		inner: [],
	};
	report( icon, context );
	report( label, context );
	return node;
}

function convertSpacer( block, context ) {
	return {
		name: 'cf65/spacer',
		attributes: {
			...common( block, { ...context, flush: true } ),
			height: block.lengths( 'height' ) ?? { desktop: '50px' },
		},
		inner: [],
	};
}

function convertCountUp( block, context ) {
	const text = block.find( '.stk-block-count-up__text' );
	block.cssEach( '&', 'line-height', block.lengths( 'lineHeight', 'em' ) );
	block.css( '&', 'font-weight', fontWeight( block ) );
	const duration = Number( block.get( 'duration' ) );
	block.get( 'text' );
	return {
		name: 'cf65/count-up',
		attributes: {
			...common( block, { ...context, text: true } ),
			number: text?.textContent.trim() ?? '',
			duration: duration > 0 ? duration / 1000 : undefined,
			textAlign:
				block.choice( 'contentAlign', TEXT_ALIGN ) ?? context.align,
			numberSize: block.lengths( 'fontSize' ) ?? { desktop: '48px' },
			numberColor: block.color( 'textColor1' ),
		},
		inner: [],
	};
}

function convertVideoPopup( block, context ) {
	const part = ( name ) => {
		const raw = block.inner.find(
			( inner ) => inner.blockName === PREFIX + name
		);
		return raw && new Reader( raw );
	};
	const url = nonEmpty(
		block.get( 'videoLink' ),
		block.root?.dataset.video || undefined
	);
	if ( ! /^https?:/.test( url ?? '' ) ) {
		return null;
	}
	const attributes = { ...common( block, context ), videoUrl: url };
	const image = part( 'image' );
	if ( image ) {
		const { attributes: found } = convertImage( image, {
			...base( context ),
			flush: true,
		} );
		attributes.imageUrl = found.url;
		attributes.imageId = found.id;
		attributes.width = found.width;
		attributes.height = found.height;
		attributes.borderRadius =
			found.borderRadius ?? radius( image, 'block' ).value;
		report( image, context );
	}
	if ( ! attributes.imageUrl ) {
		// Ohne Bild zeigt Stackable nur den Knopf, cf65 sonst eine Fläche.
		const LINK = '.cf65-video-popup__link';
		block.css( LINK, 'width', 'var(--cf65-video-play-size)' );
		block.css( LINK, 'aspect-ratio', '1' );
		block.css( LINK, 'margin', '0 auto' );
		block.css( LINK, 'border-radius', '50%' );
		block.css( LINK, 'background', 'none' );
	}
	const icon = part( 'icon' );
	if ( icon ) {
		const shape = iconShape( icon );
		const size = icon.lengths( 'iconSize' )?.desktop ?? '36px';
		const space = shape.shapePadding ?? '0';
		icon.get( 'icon' );
		icon.get( 'contentAlign' );
		const total = add( size, add( space, space ) );
		attributes.playSize = total.startsWith( 'calc' ) ? size : total;
		attributes.playColor = icon.color( 'iconColor1' );
		attributes.playBackground = shape.shapeColor;
		report( icon, context );
	}
	return { name: 'cf65/video-popup', attributes, inner: [] };
}

function convertCarousel( block, context ) {
	const slides = block.inner.map( ( raw ) => new Reader( raw ) );
	if ( slides.some( ( slide ) => slide.name !== `${ PREFIX }column` ) ) {
		return null;
	}
	const fade = block.get( 'carouselType' ) === 'fade';
	const count = Number( block.get( 'slidesToShow' ) ?? 1 );
	block.get( 'slidesToShowTablet' );
	block.get( 'slidesToShowMobile' );
	if ( fade ) {
		context.notes.push( { block: block.name, type: 'fade' } );
	} else if ( count > 1 ) {
		context.notes.push( {
			block: block.name,
			type: 'slides',
			value: String( count ),
		} );
	}
	const align = { center: 'center', 'flex-end': 'end' }[
		block.get( 'blockVerticalAlign' )
	];
	const attributes = {
		...common( block, context ),
		...box( block, 'block', block.attrs.hasBackground ),
		...paddingPanels( block, block.sides( 'blockPadding' ) ),
	};
	return {
		name: 'cf65/carousel',
		attributes,
		inner: slides.map( ( slide ) => {
			const node = convertColumn( slide, base( context ) );
			const { backgroundColor, padding, minHeight, ...rest } =
				node.attributes;
			delete rest.width;
			if ( minHeight ) {
				rest.customCss = [
					rest.customCss,
					`& {\n\tmin-height: ${ minHeight.desktop };\n}`,
				]
					.filter( Boolean )
					.join( '\n' );
			}
			return {
				name: 'cf65/carousel-slide',
				attributes: compact( {
					...rest,
					styleBackgroundColor: backgroundColor,
					stylePaddingBlock: padding,
					stylePaddingInline: padding,
					verticalAlign: align,
				} ),
				inner: node.inner,
			};
		} ),
	};
}

function convertScroller( block, context ) {
	const width = block.lengths( 'horizontalScrollerColumnWidth' );
	const gap = block.lengths( 'horizontalScrollerColumnGap' ) ?? {
		desktop: '0',
	};
	const track = block.color( 'scrollbarTrackColor' );
	const thumb = block.color( 'scrollbarThumbColor' );
	const TRACK = '.cf65-scroller__track';
	if ( track || thumb ) {
		block.css(
			TRACK,
			'scrollbar-color',
			`${ thumb ?? 'currentcolor' } ${ track ?? 'transparent' }`
		);
	}
	const bar = block.get( 'scrollbarHeight' );
	return {
		name: 'cf65/horizontal-scroller',
		attributes: {
			...common( block, context ),
			...box( block, 'block', block.attrs.hasBackground ),
			...paddingPanels(
				block,
				block.sides(
					'blockPadding',
					block.attrs.hasBackground ? BACKGROUND_PADDING : undefined
				)
			),
			itemWidth: width ?? { desktop: '300px' },
			gap,
			snap: 'start',
			scrollbar:
				bar !== undefined && Number( bar ) < 8 ? 'thin' : undefined,
		},
		// Spalten sind nur in „Spalten“ erlaubt: jede bekommt ihre eigene.
		inner: block.inner.map( ( raw ) => {
			if ( raw.blockName !== `${ PREFIX }column` ) {
				return convertBlock( raw, { ...base( context ), last: true } );
			}
			const column = new Reader( raw );
			const spacing = column.sides( 'columnSpacing', COLUMN_MARGIN );
			return {
				name: 'cf65/columns',
				attributes: { gap: { desktop: '0' } },
				inner: [
					convertColumn( column, base( context ), { spacing } ),
				],
			};
		} ),
	};
}

const CONVERTERS = {
	columns: convertColumns,
	heading: convertText,
	text: convertText,
	subtitle: convertSubtitle,
	button: convertButton,
	'button-group': convertButtonGroup,
	image: convertImage,
	icon: convertIcon,
	'icon-label': convertIconLabel,
	spacer: convertSpacer,
	'count-up': convertCountUp,
	'video-popup': convertVideoPopup,
	carousel: convertCarousel,
	'horizontal-scroller': convertScroller,
};

// * Meldet gesetzte Attribute, die nicht übertragen wurden.
function report( block, context ) {
	for ( const key of block.unused ) {
		context.notes.push( {
			block: block.name,
			type: 'attribute',
			value: key,
		} );
	}
}

// * Eigenes CSS anhängen, leere Attribute entfernen, Rest melden.
function finish( block, name, attributes, inner, context ) {
	report( block, context );
	return {
		name,
		attributes: compact( { ...attributes, customCss: block.customCss } ),
		inner,
	};
}

/**
 * @param {Object}  raw     Geparster Block.
 * @param {Context} context Umgebung.
 * @return {Object} Knoten.
 */
function convertBlock( raw, context ) {
	const isStackable = raw.blockName?.startsWith( PREFIX );
	if ( ! isStackable ) {
		return raw.innerBlocks?.length
			? {
					raw,
					inner: raw.innerBlocks.map( ( inner ) =>
						convertBlock( inner, {
							...base( context ),
							align: undefined,
						} )
					),
				}
			: { raw };
	}
	const convert = Object.hasOwn(
		CONVERTERS,
		raw.blockName.slice( PREFIX.length )
	)
		? CONVERTERS[ raw.blockName.slice( PREFIX.length ) ]
		: null;
	const block = new Reader( raw );
	const node = convert?.( block, context );
	if ( ! node ) {
		// Unbekannt oder unerwarteter Aufbau: samt Inhalt unverändert lassen.
		context.notes.push( { block: raw.blockName, type: 'unsupported' } );
		return { raw };
	}
	return finish( block, node.name, node.attributes, node.inner, context );
}

/**
 * Wandelt alle Stackable-Blöcke einer Liste um.
 *
 * @param {Object[]}                blocks Geparste Blöcke.
 * @param {(svg: string) => string} icons  Liefert den Icon-Namen zu einem SVG.
 * @return {{nodes: Object[], notes: Object[]}} Knoten und Hinweise.
 */
export function convertStackable( blocks, icons ) {
	const notes = [];
	return {
		nodes: blocks.map( ( raw ) => convertBlock( raw, { notes, icons } ) ),
		notes,
	};
}
