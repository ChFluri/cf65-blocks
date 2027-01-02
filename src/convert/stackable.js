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
import { sanitizeBackgroundVideo } from '../advanced/background-video';
import imageMetadata from '../blocks/image/block.json';
import { TEXT_STYLES } from '../components/text-attributes';
import {
	sanitizeAngle,
	sanitizeFilter,
	sanitizeLength,
	sanitizeShadow,
	sanitizeUrl,
} from '../security/sanitize';
import Reader, { addSides, uniform } from './reader';
import {
	add,
	color,
	deviceKey,
	DEVICES,
	isEmpty,
	length,
	negative,
	SIDES,
} from './values';

export const PREFIX = 'stackable/';

const BLOCK_MARGIN = { desktop: '24px', mobile: '16px' };
const COLUMN_MARGIN = { desktop: '12px', mobile: '8px' };
export const capital = ( text ) => text[ 0 ].toUpperCase() + text.slice( 1 );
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
// * Ohne `stretch`: wirkt auf der Hauptachse von Spalten nicht.
const JUSTIFY_CONTENT = Object.fromEntries(
	Object.entries( CONTENT_ALIGN ).filter( ( [ key ] ) => key !== 'stretch' )
);
export const WEIGHTS = [ 100, 200, 300, 400, 500, 600, 700, 800, 900 ].map(
	String
);
const TRANSFORM =
	/(translate|translateX|translateY|scale|rotate)\(\s*([^()]+?)\s*\)\s*/g;
const TRANSFORM_HOVER = /^translate([XY])\((-?[0-9.]+(?:px|em|rem|%))\)$/;
const TRANSLATE = /translate([XY])\((-?[0-9.]+(?:px|em|rem|%))\)/g;
const BACKGROUND_POSITIONS = [
	'center center',
	'top center',
	'bottom center',
	'center left',
	'center right',
];
const BLEND_MODES = imageMetadata.supports.cf65.styles.find(
	( { attr } ) => attr === 'overlayBlend'
).values;
export const CONTENT_WIDTHS = {
	content: 'var(--cf65-content-size)',
	wide: 'var(--cf65-wide-size)',
};

/**
 * @typedef {Object} Context
 * @property {Object[]} notes       Hinweise für den Benutzer.
 * @property {Map}      icons       SVG → Icon-Name.
 * @property {Object}   [align]     Geerbte Textausrichtung.
 * @property {boolean}  [last]      Letzter Block im Elternblock (kein Abstand unten).
 * @property {boolean}  [flush]     Abstände regelt der Elternblock.
 * @property {boolean}  [ownMargin] Mit `flush`: eigene Abstände gelten trotzdem.
 * @property {boolean}  [blocksy]   Das Theme ist Blocksy; es gibt Stackable eigene Vorgaben.
 * @property {boolean}  [flow]      Oberste Ebene: Abstände fallen zusammen.
 */

// * Attribute ohne Wert weglassen.
export const compact = ( attributes ) =>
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

const FONTS = {
	'Sans-Serif': 'var(--cf65-font-sans)',
	Serif: 'var(--cf65-font-serif)',
	Monospace: 'var(--cf65-font-mono)',
};

// * Ob jedes Gerät einen Wert hat, den ein Längen-Attribut fasst.
const isLengths = ( values ) =>
	Object.values( values ).every(
		( value ) => sanitizeLength( value ) !== null
	);

/**
 * Zeilenhöhe als Zahl; feste Höhen (`px`) gehen in eigenes CSS.
 *
 * @param {Reader} block Block.
 * @return {Object|undefined} Werte pro Gerät.
 */
function lineHeight( block ) {
	const values = block.lengths( 'lineHeight', 'em' );
	const entries = Object.entries( values ?? {} );
	if ( entries.every( ( [ , value ] ) => /^[0-9.]+em$/.test( value ) ) ) {
		return entries.length
			? Object.fromEntries(
					entries.map( ( [ device, value ] ) => [
						device,
						value.slice( 0, -2 ),
					] )
				)
			: undefined;
	}
	block.cssEach( '&', 'line-height', values );
	return undefined;
}

/**
 * Buchstabenabstand; Werte pro Gerät gehen in eigenes CSS.
 *
 * @param {Reader} block Block.
 * @return {string|undefined} Länge.
 */
function letterSpacing( block ) {
	const values = block.lengths( 'letterSpacing' );
	if (
		values &&
		Object.keys( values ).join() === 'desktop' &&
		isLengths( values )
	) {
		return values.desktop;
	}
	block.cssEach( '&', 'letter-spacing', values );
	return undefined;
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
		styleHoverParent: block.hoverParent || undefined,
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
		if (
			context.flush &&
			! context.ownMargin &&
			( side === 'top' || side === 'bottom' )
		) {
			// Icon mit Text, Popup, Button-Gruppe: Stackable setzt 0.
			continue;
		}
		const set = compact( values );
		if ( ! Object.keys( set ).length ) {
			continue;
		}
		attributes[ `styleMargin${ capital( side ) }` ] = set;
	}

	const width = block.lengths( 'blockWidth' );
	if ( width && isLengths( width ) ) {
		attributes.styleMaxWidth = width;
	} else if ( width ) {
		block.cssEach( '&', 'max-width', width );
		block.css( '&', 'width', '100%' );
	}
	attributes.styleBlockAlign = {
		center: 'auto',
		'flex-end': 'auto 0',
		'flex-start': '0 auto',
	}[ block.get( 'blockHorizontalAlign' ) ];
	if ( attributes.styleBlockAlign ) {
		delete attributes.styleMarginLeft;
		delete attributes.styleMarginRight;
	}

	const offset = block.sides( 'positionNum' ) ?? {};
	Object.assign(
		attributes,
		sideValues( block, offset, 'styleOffset', {
			property: ( side ) => side,
		} )
	);
	const position = block.get( 'position' );
	if ( [ 'relative', 'absolute', 'sticky', 'fixed' ].includes( position ) ) {
		attributes.stylePosition = { desktop: position };
	}
	const zIndex = block.each( 'zIndex', ( value ) =>
		! isEmpty( value ) && Number.isInteger( Number( value ) )
			? String( value )
			: undefined
	);
	if ( zIndex ) {
		attributes.styleZIndex = zIndex;
	}
	const overflow = block.get( 'overflow' );
	if ( [ 'visible', 'hidden', 'auto' ].includes( overflow ) ) {
		attributes.styleOverflow = overflow;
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

	const opacityHover = block.get( 'opacityHover' );
	if (
		opacityHover !== undefined &&
		Number.isFinite( Number( opacityHover ) )
	) {
		attributes.styleOpacityHover = String( opacityHover );
	}
	Object.assign( attributes, transforms( block, offset ) );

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
 * @param {unknown} value CSS-Wert von `transform`.
 * @return {Object|null} `{ X, Y, Scale, Rotate }`; null, wenn mehr darin steht.
 */
function parseTransform( value ) {
	const text = String( value ?? '' ).trim();
	const result = {};
	const rest = text.replace( TRANSFORM, ( match, name, content ) => {
		const values = content.split( /\s*,\s*/ );
		const first = values[ 0 ];
		if ( name === 'scale' && values.length === 1 && Number( first ) >= 0 ) {
			result.Scale = String( Number( first ) );
		} else if ( name === 'rotate' && sanitizeAngle( first ) ) {
			result.Rotate = first;
		} else if (
			name.startsWith( 'translate' ) &&
			values.length <= ( name === 'translate' ? 2 : 1 ) &&
			values.every( ( part ) => sanitizeLength( part ) !== null )
		) {
			if ( name === 'translate' ) {
				[ result.X, result.Y ] = values;
			} else {
				result[ name.slice( -1 ) ] = first;
			}
		} else {
			return match;
		}
		return '';
	} );
	return rest ? null : compact( result );
}

const TRANSFORM_KEYS = {
	X: 'styleTranslateX',
	Y: 'styleTranslateY',
	Scale: 'styleScale',
	Rotate: 'styleRotate',
};

/**
 * Verschieben, Drehen, Skalieren; dazu der Versatz bei Hover, der bei uns
 * eine Verschiebung ist.
 *
 * @param {Reader} block  Block.
 * @param {Object} offset Versatz pro Gerät.
 * @return {Object} Attribute.
 */
function transforms( block, offset ) {
	const attributes = {};
	for ( const [ key, suffix ] of [
		[ 'transform', '' ],
		[ 'transformHover', 'Hover' ],
	] ) {
		const values = parseTransform( block.get( key ) );
		if ( ! values ) {
			block.clean( key, undefined );
			continue;
		}
		for ( const [ name, value ] of Object.entries( values ) ) {
			attributes[ TRANSFORM_KEYS[ name ] + suffix ] = suffix
				? value
				: { desktop: value };
		}
	}

	const hover = block.sides( 'positionNumHover' )?.desktop ?? {};
	const base = offset.desktop ?? {};
	for ( const [ axis, start, end ] of [
		[ 'X', 'left', 'right' ],
		[ 'Y', 'top', 'bottom' ],
	] ) {
		const side = hover[ start ] !== undefined ? start : end;
		const [ from, to ] = [ base[ side ] ?? '0', hover[ side ] ];
		if ( to === undefined || from === to ) {
			continue;
		}
		const shift =
			side === start
				? add( to, negative( from ) )
				: add( from, negative( to ) );
		const key = `${ TRANSFORM_KEYS[ axis ] }Hover`;
		if ( attributes[ key ] || sanitizeLength( shift ) === null ) {
			block.used.delete( 'positionNumHover' );
		} else {
			attributes[ key ] = shift;
		}
	}
	return attributes;
}

/**
 * Rahmen, Radius, Schatten, Hintergrund und Farbschicht. Der Präfix ist
 * `block` (äusseres Element) oder `container`.
 *
 * @param {Reader}  block  Block.
 * @param {string}  prefix Präfix der Attribute.
 * @param {boolean} active Ob Stackable den Hintergrund ausgibt.
 * @return {Object} Attribute.
 */
function box( block, prefix, active ) {
	const attributes = {};
	const put = ( key, property, value, simple = true ) => {
		if ( value === undefined ) {
			return;
		}
		if ( simple ) {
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
	const borderHover = block.color( `${ prefix }BorderColorHover` );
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
		put( 'styleBorderColorHover', 'border-color', borderHover );
		if ( simple ) {
			put( 'styleBorderWidth', 'border-width', same.desktop );
		} else {
			// Seiten ohne eigenen Wert sind 0.
			Object.assign(
				attributes,
				Object.fromEntries(
					Object.entries(
						sideValues( block, width, 'styleBorderWidth', {
							property: ( side ) => `border-${ side }-width`,
						} )
					).filter( ( [ , values ] ) =>
						Object.values( values ).some( ( v ) => v !== '0' )
					)
				)
			);
		}
	}

	const { corners, value } = radius( block, prefix );
	put( 'styleBorderRadius', 'border-radius', value );
	Object.entries( corners ?? {} ).forEach( ( [ corner, size ] ) =>
		put(
			`styleBorderRadius${ corner }`,
			`border-${ corner
				.replace( /(?!^)([A-Z])/, '-$1' )
				.toLowerCase() }-radius`,
			size
		)
	);
	if ( ( value ?? corners ) && isEmpty( block.attrs.overflow ) ) {
		attributes.styleOverflow = 'hidden';
	}

	const shadow = block.get( `${ prefix }Shadow` );
	if ( shadow !== 'none' ) {
		put(
			'styleShadow',
			'box-shadow',
			shadow,
			sanitizeShadow( shadow ) !== null
		);
	}
	const shadowHover = sanitizeShadow( block.get( `${ prefix }ShadowHover` ) );
	if ( shadowHover ) {
		attributes.styleShadowHover = shadowHover;
	} else {
		block.clean( `${ prefix }ShadowHover`, undefined );
	}

	if ( ! active ) {
		// Ohne „Hintergrund“ gibt Stackable gespeicherte Farben nicht aus.
		[ 'BackgroundColor', 'BackgroundColorHover' ].forEach( ( key ) =>
			block.get( prefix + key )
		);
		return attributes;
	}

	return Object.assign( attributes, backgroundAttributes( block, prefix ) );
}

/**
 * Verlauf aus älteren Stackable-Versionen: zwei Farben, Richtung und Lagen
 * in eigenen Attributen.
 *
 * @param {Reader}                  block Block.
 * @param {(key: string) => string} name  Attribut mit Präfix.
 * @return {{from?: string, to?: string, angle: string, places: string[]|null}|null} Verlauf.
 */
function oldGradient( block, name ) {
	const keys = [
		'BackgroundColor2',
		'BackgroundGradientDirection',
		'BackgroundGradientLocation1',
		'BackgroundGradientLocation2',
	].map( name );
	keys.forEach( ( key ) => block.get( key ) );
	if (
		isEmpty( block.attrs[ keys[ 0 ] ] ) ||
		block.attrs[ name( 'BackgroundColorType' ) ] !== 'gradient' ||
		/gradient\(/.test( String( block.attrs[ name( 'BackgroundColor' ) ] ) )
	) {
		return null;
	}
	const [ angle, ...places ] = [ 90, 0, 100 ].map( ( fallback, i ) => {
		const value = Number( block.get( keys[ i + 1 ] ) ?? fallback );
		return Number.isFinite( value ) ? value : fallback;
	} );
	return {
		from: block.color( name( 'BackgroundColor' ) ),
		to: block.color( name( 'BackgroundColor2' ) ),
		angle: `${ angle }deg`,
		places:
			places[ 0 ] === 0 && places[ 1 ] === 100
				? null
				: places.map( ( place ) => `${ place }%` ),
	};
}

/** Linearer Verlauf mit genau zwei Farben am Anfang und am Ende. */
export const GRADIENT =
	/^linear-gradient\(\s*(-?[0-9.]+)deg\s*,\s*((?:rgba?\([^()]*\)|[^(),])+?)(?:\s+0%)?\s*,\s*((?:rgba?\([^()]*\)|[^(),])+?)(?:\s+100%)?\s*\)$/i;

/** Blöcke, deren cf65-Gegenstück ein Hintergrundvideo kennt. */
const VIDEO_BLOCKS = [ 'columns', 'column', 'card', 'hero' ].map(
	( name ) => PREFIX + name
);

const hasMedia = ( block, name ) =>
	[ 'BackgroundMediaUrl', 'BackgroundMediaExternalUrl' ].some( ( key ) =>
		DEVICES.some(
			( device ) =>
				! isEmpty( block.attrs[ deviceKey( name( key ), device ) ] )
		)
	);

const BACKGROUND_SIZES = [ 'cover', 'contain', 'auto' ];

const FOCUS = {
	left: '0%',
	top: '0%',
	center: '50%',
	right: '100%',
	bottom: '100%',
};

/**
 * Farbe, Verlauf, Bild oder Video des Hintergrunds und die Farbschicht.
 *
 * @param {Reader} block  Block.
 * @param {string} prefix Präfix der Attribute.
 * @return {Object} Attribute.
 */
function backgroundAttributes( block, prefix ) {
	const attributes = {};
	const name = ( key ) => `${ prefix }${ key }`;

	const old = oldGradient( block, name );
	if ( old?.places && old.from && old.to && ! hasMedia( block, name ) ) {
		// Lagen der Farben haben keine eigene Einstellung.
		block.get( name( 'BackgroundColorType' ) );
		block.css(
			'&',
			'background-image',
			`linear-gradient(${ old.angle }, ${ old.from } ${ old.places[ 0 ] }, ${ old.to } ${ old.places[ 1 ] })`
		);
		return attributes;
	}
	const colorKey = name( 'BackgroundColor' );
	const gradient =
		! old &&
		( block.get( name( 'BackgroundColorType' ) ) === 'gradient' ||
			/gradient\(/.test( String( block.attrs[ colorKey ] ?? '' ) ) );
	block.get( name( 'BackgroundColorType' ) );
	const stops = gradient && GRADIENT.exec( block.get( colorKey ) ?? '' );
	const first = stops
		? color( stops[ 2 ].trim() )
		: ! gradient && block.color( colorKey );
	const second = stops ? color( stops[ 3 ].trim() ) : old?.to;
	const two = Boolean( first && second );
	if ( gradient && ! two ) {
		// Mehr als zwei Farben oder ein anderer Verlauf.
		block.clean( colorKey, undefined );
	}
	const angle = two
		? ( old?.angle ?? `${ Number( stops[ 1 ] ) }deg` )
		: undefined;
	const hover = block.color( name( 'BackgroundColorHover' ) );
	Object.assign(
		attributes,
		compact( {
			styleBackgroundColor: first || undefined,
			styleBackgroundColorHover: hover,
		} )
	);

	const urls = {};
	for ( const device of DEVICES ) {
		const own = block.get(
			deviceKey( name( 'BackgroundMediaUrl' ), device )
		);
		const external = block.get(
			deviceKey( name( 'BackgroundMediaExternalUrl' ), device )
		);
		const url = external ?? own;
		if ( url ) {
			const id = Number(
				block.attrs[ deviceKey( name( 'BackgroundMediaId' ), device ) ]
			);
			urls[ device ] = {
				url,
				...( ! external && Number.isInteger( id ) && id > 0
					? { id }
					: {} ),
			};
		}
	}
	const isVideo = ( media ) =>
		/\.(?:mp4|ogg|webm)$/i.test( media?.url ?? '' );
	if ( isVideo( urls.desktop ) ) {
		const video =
			VIDEO_BLOCKS.includes( block.name ) &&
			sanitizeBackgroundVideo( urls.desktop );
		if ( video ) {
			attributes.cf65BackgroundVideo = video;
		} else {
			block.clean( name( 'BackgroundMediaUrl' ), undefined );
		}
		// Das Vorschaubild steht hinter dem Video.
		delete urls.desktop;
		const poster = block.get( name( 'BackgroundMediaThumbnailUrl' ) );
		if ( poster ) {
			urls.desktop = { url: poster };
		}
	}
	for ( const device of [ 'tablet', 'mobile' ] ) {
		if ( isVideo( urls[ device ] ) ) {
			block.clean(
				deviceKey( name( 'BackgroundMediaUrl' ), device ),
				undefined
			);
			delete urls[ device ];
		}
	}

	const { desktop, ...smaller } = urls;
	const hasImage = Object.keys( urls ).length > 0;
	if ( hasImage ) {
		if ( desktop ) {
			attributes.styleBackgroundImage = desktop;
		}
		if ( Object.keys( smaller ).length ) {
			attributes.styleBackgroundImages = smaller;
		}
		Object.assign( attributes, imageLayout( block, name ) );
	}
	if ( ! hasImage && ! attributes.cf65BackgroundVideo ) {
		if ( two ) {
			attributes.styleBackgroundColor2 = second;
			attributes.styleBackgroundAngle = angle;
		}
		return attributes;
	}

	// Die Farbe liegt als Schicht über dem Bild oder Video.
	const key = name( 'BackgroundTintStrength' );
	const opacity = ( value ) =>
		String( Math.min( Math.round( Number( value ) ) / 10, 1 ) );
	const strength = opacity( block.get( key ) ?? 5 );
	const strengthHover = block.get( `${ key }Hover` );
	const isSet = block.attrs[ key ] !== 0 && strength !== '0';
	if ( first && ( isSet || strengthHover !== undefined ) ) {
		Object.assign(
			attributes,
			compact( {
				styleOverlayColor: first,
				styleOverlayColorHover: hover,
				styleOverlayColor2: second,
				styleOverlayAngle: angle,
				styleOverlayOpacity: isSet ? strength : '0',
				styleOverlayOpacityHover:
					strengthHover === undefined
						? undefined
						: opacity( strengthHover ),
			} )
		);
		if ( old?.places && second ) {
			block.css(
				'&::before',
				'background-image',
				`linear-gradient(${ old.angle }, ${ first } ${ old.places[ 0 ] }, ${ second } ${ old.places[ 1 ] })`
			);
		}
	}
	return attributes;
}

/**
 * Lage, Grösse, Wiederholung, Fixierung und Mischmodus des Hintergrundbilds.
 *
 * @param {Reader}                  block Block.
 * @param {(key: string) => string} name  Attribut mit Präfix.
 * @return {Object} Attribute.
 */
function imageLayout( block, name ) {
	const attributes = { styleBackgroundPosition: 'center center' };

	const position = block.each( name( 'BackgroundPosition' ), ( value ) =>
		/^(?:top|center|bottom) (?:left|center|right)$/.test( value )
			? value
			: undefined
	);
	if (
		position?.desktop &&
		Object.keys( position ).length === 1 &&
		BACKGROUND_POSITIONS.includes( position.desktop )
	) {
		attributes.styleBackgroundPosition = position.desktop;
	} else if ( position ) {
		[ 'FocusY', 'FocusX' ].forEach( ( key, i ) => {
			attributes[ `styleBackground${ key }` ] = Object.fromEntries(
				Object.entries( position ).map( ( [ device, value ] ) => [
					device,
					FOCUS[ value.split( ' ' )[ i ] ],
				] )
			);
		} );
	}

	attributes.styleBackgroundSize = 'cover';
	const custom = block.lengths( name( 'BackgroundCustomSize' ), '%' );
	const sizes = block.each( name( 'BackgroundSize' ), ( value ) =>
		value === 'custom' || BACKGROUND_SIZES.includes( value )
			? value
			: undefined
	);
	for ( const [ device, value ] of Object.entries( sizes ?? {} ) ) {
		if ( value === 'custom' ) {
			if ( custom?.[ device ] ) {
				attributes.styleBackgroundWidth = {
					...attributes.styleBackgroundWidth,
					[ device ]: custom[ device ],
				};
			}
		} else if ( device === 'desktop' ) {
			attributes.styleBackgroundSize = value;
		} else {
			block.css( '&', 'background-size', value, device );
		}
	}

	const repeat = block.each( name( 'BackgroundRepeat' ), ( value ) =>
		[ 'no-repeat', 'repeat', 'repeat-x', 'repeat-y' ].includes( value )
			? value
			: undefined
	);
	attributes.styleBackgroundRepeat = repeat?.desktop ?? 'no-repeat';
	for ( const device of [ 'tablet', 'mobile' ] ) {
		block.css( '&', 'background-repeat', repeat?.[ device ], device );
	}

	if ( block.get( name( 'FixedBackground' ) ) ) {
		attributes.styleBackgroundAttachment = {
			desktop: 'fixed',
			tablet: 'scroll',
		};
	}
	const blend = block.get( name( 'BackgroundImageBlendMode' ) );
	if ( BLEND_MODES.includes( blend ) ) {
		attributes.styleBackgroundBlend = blend;
	} else {
		block.clean( name( 'BackgroundImageBlendMode' ), undefined );
	}
	return attributes;
}

/**
 * Eckenradius: neue Form (vier Ecken) oder alte Form (Zahl).
 *
 * @param {Reader} block  Block.
 * @param {string} prefix Präfix der Attribute.
 * @return {{value?: string, css?: string, corners?: Object<string, string>}} Ein Wert oder einer pro Ecke.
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
		: {
				css: list.join( ' ' ),
				corners: Object.fromEntries(
					[ 'TopLeft', 'TopRight', 'BottomRight', 'BottomLeft' ].map(
						( corner, i ) => [ corner, list[ i ] ]
					)
				),
			};
}

/**
 * @param {{corners?: Object<string, string>}} result Ergebnis von `radius()`.
 * @param {string}                             prefix Anfang der Attributnamen.
 * @return {Object} Radius pro Ecke; leer, wenn alle gleich sind.
 */
const cornerValues = ( result, prefix ) =>
	Object.fromEntries(
		Object.entries( result.corners ?? {} ).map( ( [ corner, value ] ) => [
			prefix + corner,
			value,
		] )
	);

/**
 * Innenabstand über die Panels: oben/unten und links/rechts gemeinsam oder,
 * wenn sie verschieden sind, pro Seite.
 *
 * @param {Reader}           block   Block.
 * @param {Object|undefined} padding Seiten pro Gerät.
 * @return {Object} Attribute.
 */
const paddingPanels = ( block, padding ) =>
	axisValues( block, padding, 'stylePadding' );

/**
 * Innenabstand: gemeinsam pro Achse, sonst pro Seite.
 *
 * @param {Reader} block   Block.
 * @param {Object} padding Seiten pro Gerät.
 * @param {string} prefix  Anfang der Attributnamen.
 * @param {string} target  Selektor für eigenes CSS.
 * @return {Object} Attribute.
 */
export function axisValues( block, padding, prefix, target = '&' ) {
	const attributes = {};
	for ( const [ key, sides ] of [
		[ `${ prefix }Block`, [ 'top', 'bottom' ] ],
		[ `${ prefix }Inline`, [ 'left', 'right' ] ],
	] ) {
		const same = uniform( padding, sides );
		if ( same ) {
			attributes[ key ] = same;
		} else if ( same === null ) {
			Object.assign(
				attributes,
				sideValues( block, padding, prefix, {
					sides,
					target,
				} )
			);
		}
	}
	return attributes;
}

/**
 * Innenabstand oder Versatz pro Seite. Werte, die das Attribut nicht fasst (`calc()`),
 * bleiben eigenes CSS.
 *
 * @param {Reader}                   block              Block.
 * @param {Object}                   padding            Seiten pro Gerät.
 * @param {string}                   prefix             Anfang der Attributnamen.
 * @param {Object}                   [options]
 * @param {string[]}                 [options.sides]    Seiten.
 * @param {(side: string) => string} [options.property] CSS-Eigenschaft einer Seite.
 * @param {string}                   [options.target]   Selektor für eigenes CSS.
 * @return {Object} Attribute.
 */
export function sideValues(
	block,
	padding,
	prefix,
	{
		sides = SIDES,
		property = ( side ) => `padding-${ side }`,
		target = '&',
	} = {}
) {
	const attributes = {};
	for ( const side of sides ) {
		const values = compact(
			Object.fromEntries(
				DEVICES.map( ( device ) => [
					device,
					padding[ device ]?.[ side ],
				] )
			)
		);
		if ( ! Object.keys( values ).length ) {
			continue;
		}
		if (
			Object.values( values ).every(
				( value ) => sanitizeLength( value ) !== null
			)
		) {
			attributes[ prefix + capital( side ) ] = values;
		} else {
			block.cssEach( target, property( side ), values );
		}
	}
	return attributes;
}

/**
 * Kindblöcke umwandeln.
 *
 * @param {Object[]} list    Kindblöcke.
 * @param {Context}  context Umgebung.
 * @return {Object[]} Knoten.
 */
const children = ( list, context ) =>
	mergeSiblings(
		list.map( ( raw, index ) =>
			convertBlock( raw, {
				...context,
				last: index === list.length - 1,
			} )
		)
	);

// * Umgebung ohne Angaben, die nur für einen Block gelten.
const base = ( { notes, icons, align, blocksy } ) => ( {
	notes,
	icons,
	align,
	blocksy,
} );

/* ---------------------------------------------------------------- Spalten */

/**
 * Breiten der Spalten. Ergeben sie mehr als 100 %, brechen die Spalten um:
 * gleiche Breiten werden „Spalten pro Zeile“, bei ungleichen zählt der
 * Abstand in die Breiten.
 *
 * @param {Reader[]} columns Spalten.
 * @param {string}   gap     Abstand der Spalten.
 * @return {{widths: Object[], perRow?: Object, wrap?: Object, gapMode?: string}} Breite pro Spalte, Umbruch pro Gerät und ob der Abstand in die Breiten zählt.
 */
export function columnWidths( columns, gap ) {
	const own = columns.map( ( column ) =>
		column.lengths( 'columnWidth', '%' )
	);
	const widths = own.map( ( width ) => ( { ...width } ) );
	const perRow = {};
	const wrap = {};
	const percent = ( value ) =>
		value?.endsWith( '%' ) ? parseFloat( value ) : undefined;
	let current = columns.map( () => undefined );
	let state;
	let include = false;
	for ( const device of DEVICES ) {
		const mobile = device === 'mobile';
		current = own.map( ( width, i ) =>
			mobile ? width?.mobile : ( width?.[ device ] ?? current[ i ] )
		);
		const shares = current.map(
			( value ) =>
				percent( value ) ?? ( mobile ? 100 : 100 / columns.length )
		);
		const wraps = mobile
			? shares.some( ( share ) => share < 100 )
			: shares.reduce( ( sum, share ) => sum + share, 0 ) > 101;
		if ( wraps ) {
			const count = Math.round( 100 / shares[ 0 ] );
			const equal =
				count >= 1 &&
				count <= 6 &&
				shares.every(
					( share ) => Math.abs( share - 100 / count ) < 0.5
				) &&
				current.every( ( value ) => ! value || percent( value ) );
			if ( equal ) {
				perRow[ device ] = String( count );
				widths.forEach( ( width ) => delete width[ device ] );
				state = 'wrap';
				continue;
			}
			include ||= gap !== '0' && shares.some( ( share ) => share < 100 );
		} else if ( ! mobile && current.every( percent ) ) {
			// Stackable zieht jeder Spalte gleich viel Abstand ab, ohne
			// diese Angabe verteilt er sich nach der Breite.
			const offset = Math.max(
				...shares.map( ( share ) =>
					Math.abs( share / 100 - 1 / columns.length )
				)
			);
			include ||=
				offset * ( columns.length - 1 ) * ( parseFloat( gap ) || 0 ) >
				2;
		}
		// Ohne Angabe bricht nur die mobile Ansicht um.
		const wanted = wraps || mobile ? 'wrap' : 'nowrap';
		if ( ( state ?? ( mobile ? 'wrap' : 'nowrap' ) ) !== wanted ) {
			wrap[ device ] = wanted;
			state = wanted;
		}
	}
	const filled = ( values ) =>
		Object.keys( values ).length ? values : undefined;
	return {
		widths: widths.map( filled ),
		perRow: filled( perRow ),
		wrap: filled( wrap ),
		gapMode: include ? 'include' : undefined,
	};
}

/**
 * Breite eines Abschnitts und, wenn sein Inhalt schmaler ist, dessen Breite.
 *
 * @param {Reader} block Block.
 * @return {{align?: string, limit?: string}} Ausrichtung und Inhaltsbreite.
 */
function alignment( block ) {
	const align = nonEmpty(
		[ 'wide', 'full' ].find( ( value ) => block.attrs.align === value ),
		/\balign(wide|full)\b/.exec( block.attrs.className ?? '' )?.[ 1 ]
	);
	const inner = block.get( 'innerBlockContentAlign' );
	const limit =
		inner === 'alignfull' || ! align || ( align === 'wide' && inner )
			? undefined
			: CONTENT_WIDTHS[ inner === 'alignwide' ? 'wide' : 'content' ];
	return { align, limit };
}

/**
 * Reihenfolge der Spalten pro Gerät (`columnArrangement`, z. B. „2,1“).
 *
 * @param {Reader} block Spalten, Feature oder Feature-Raster.
 * @param {number} count Anzahl Spalten.
 * @return {Array<Object|undefined>} `order` pro Spalte.
 */
function columnOrder( block, count ) {
	const arrangement = block.get( 'columnArrangement' );
	const mobile = block.get( 'columnArrangementMobile' );
	const tablet = block.get( 'columnArrangementTablet' );
	const order = Array.from( { length: count }, () => ( {} ) );
	// Beim Feature steht die zweite Spalte mobil oben.
	const swapped =
		block.name === `${ PREFIX }feature` &&
		count === 2 &&
		/(?:^|\s)is-style-(?:default|horizontal)(?:\s|$)/.test(
			block.attrs.className ?? ''
		);
	for ( const [ device, value ] of Object.entries( {
		desktop: arrangement,
		tablet,
		mobile: mobile || ( ! tablet && swapped ? '2,1' : undefined ),
	} ) ) {
		const places = String( value || '' )
			.split( ',' )
			.map( Number );
		if (
			places.length !== count ||
			count > 12 ||
			new Set( places ).size !== count ||
			places.some( ( place ) => ! ( place >= 1 && place <= count ) )
		) {
			continue;
		}
		const inOrder = places.every( ( place, i ) => place === i + 1 );
		if ( inOrder && ! order[ 0 ].tablet ) {
			continue;
		}
		places.forEach( ( place, i ) => {
			order[ place - 1 ][ device ] = String( i + 1 );
		} );
	}
	return order.map( ( values ) =>
		Object.keys( values ).length ? values : undefined
	);
}

function convertColumns( block, context ) {
	// Vorgabe von Stackable, im Inhalt deshalb nicht gespeichert.
	if ( block.name === `${ PREFIX }feature-grid` ) {
		block.attrs.contentAlign ??= 'center';
	}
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
	// Mit begrenzter Inhaltsbreite zählt er zum Inhalt.
	const { align, limit } = alignment( block );
	const inside = columns.some(
		( { attrs }, i ) =>
			( limit &&
				! [ undefined, '0' ].includes(
					uniform( spacing[ i ] )?.desktop
				) ) ||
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
	const ownRowGap = block.lengths( 'rowGap' );
	const { widths, perRow, wrap, gapMode } = columnWidths(
		columns,
		gap.desktop
	);
	// Ohne Angabe liegt zwischen den Zeilen nur der Rand der Spalten.
	const plainRows = own && Object.values( own ).some( ( v ) => v !== '0' );
	const rowGap = ! ownRowGap
		? ( plainRows || undefined ) &&
			Object.fromEntries(
				Object.keys( gap ).map( ( device ) => [
					device,
					between[ device ],
				] )
			)
		: Object.fromEntries(
				Object.entries( ownRowGap ).map( ( [ device, value ] ) => [
					device,
					add( value, between[ device ] ),
				] )
			);

	// Nur das Feature hat einen Container um die Spalten.
	const container = Boolean(
		block.name === `${ PREFIX }feature` && block.attrs.hasContainer
	);
	const plain = container && ! block.attrs.hasBackground;
	let padding = block.sides(
		'blockPadding',
		block.attrs.hasBackground ? BACKGROUND_PADDING : undefined
	);
	if ( container ) {
		padding = addSides(
			padding,
			block.sides( 'containerPadding', CONTAINER_PADDING )
		);
	}
	if ( ! inside && Object.values( margin ).some( ( v ) => v !== '0' ) ) {
		// Der Rand der Spalten gilt auch aussen.
		padding = addSides( padding, spacing[ 0 ] );
	}
	let overlaps = false;
	// Überlappt der Abschnitt den vorherigen, muss er darüber liegen.
	if ( /^-/.test( length( block.attrs.blockMargin?.top ) ?? '' ) ) {
		overlaps = true;
	}

	const minHeight = nonEmpty(
		block.lengths( 'blockHeight' ),
		container ? block.lengths( 'containerHeight' ) : undefined
	);
	const order = columnOrder( block, columns.length );
	const vertical = nonEmpty(
		block.choice( 'rowAlign', FLEX_ALIGN ),
		block.choice( 'blockVerticalAlign', FLEX_ALIGN )
	);
	const childContext = {
		...base( context ),
		align: block.choice( 'contentAlign', TEXT_ALIGN ) ?? context.align,
	};
	const attributes = {
		...common( block, context ),
		...( plain && {
			styleBackgroundColor: '#ffffff',
			...( block.attrs.containerShadow !== 'none' && {
				styleShadow: '0px 4px 24px #0000000a',
			} ),
		} ),
		...compact( {
			...( container && box( block, 'container', true ) ),
			...box( block, 'block', block.attrs.hasBackground ),
		} ),
		...paddingPanels( block, padding ),
		align,
		gap,
		rowGap,
		contentWidth: limit && { desktop: limit },
		minHeight,
		verticalAlign: vertical,
		justifyContent: block.choice( 'columnJustify', JUSTIFY_CONTENT ),
		perRow,
		wrap,
		gapMode,
	};
	if ( overlaps ) {
		attributes.stylePosition ??= { desktop: 'relative' };
	}
	const nodes = columns.map( ( column, i ) =>
		convertColumn( column, childContext, {
			width: widths[ i ],
			order: order[ i ],
			spacing: inside ? spacing[ i ] : undefined,
		} )
	);
	// Ohne Breite wächst eine Spalte um ihren Innenabstand.
	const sideways = nodes.map( ( { attributes: attrs } ) =>
		JSON.stringify( [
			attrs.padding,
			attrs.paddingLeft,
			attrs.paddingRight,
			attrs.borderWidth,
		] )
	);
	if (
		! perRow?.desktop &&
		! wrap?.desktop &&
		sideways.some( ( value ) => value !== sideways[ 0 ] )
	) {
		if ( widths.every( ( width ) => ! width ) ) {
			const share = `${ Math.round( 10000 / nodes.length ) / 100 }%`;
			nodes.forEach( ( node ) => {
				node.attributes.width = { desktop: share };
			} );
		}
		if (
			nodes.every( ( node ) =>
				node.attributes.width?.desktop?.endsWith( '%' )
			)
		) {
			attributes.gapMode = 'include';
		}
	}
	return { name: 'cf65/columns', attributes, inner: nodes };
}

// * Hintergrund, Innenabstand und Inhalt einer Spalte.
function columnNode( column, context, { width, spacing } = {} ) {
	const { attrs } = column;
	const container = Boolean( attrs.hasContainer );
	const outer = Boolean( attrs.hasBackground );

	let padding = column.sides(
		'blockPadding',
		outer ? BACKGROUND_PADDING : undefined
	);
	// Innenabstand, Breite und Lage gelten auch ohne sichtbaren Container.
	padding = addSides(
		padding,
		column.sides(
			'containerPadding',
			container ? CONTAINER_PADDING : undefined
		)
	);
	padding = addSides( padding, spacing );
	const same = uniform( padding );
	const frame = {
		...( container ? box( column, 'container', true ) : {} ),
		...box( column, 'block', outer ),
	};
	const { styleBackgroundColor, styleBackgroundColorHover, ...rest } = frame;

	const vertical =
		column.choice( 'innerBlockAlign', CONTENT_ALIGN ) ??
		column.choice( 'innerBlockVerticalAlign', CONTENT_ALIGN );
	// Ausrichtung des Inhalts, wenn die Spalte höher ist als ihr Inhalt.
	const block =
		column.choice( 'blockVerticalAlign', FLEX_ALIGN ) ??
		column.choice( 'containerVerticalAlign', FLEX_ALIGN );
	const horizontal = column.get( 'innerBlockOrientation' ) === 'horizontal';
	const gap = column.lengths( 'innerBlockColumnGap' );
	const justify = column.choice( 'innerBlockJustify', CONTENT_ALIGN );
	const layout = {};
	if ( horizontal ) {
		layout.innerDirection = 'row';
		layout.innerGap = gap ?? BLOCK_MARGIN;
		layout.alignItems = vertical;
		const byText = column.each( 'contentAlign', ( value ) =>
			Object.hasOwn( JUSTIFY, value ) ? JUSTIFY[ value ] : undefined
		);
		layout.justifyContent = {
			desktop: 'space-evenly',
			...byText,
			...justify,
		};
	} else if ( vertical || block ) {
		layout.justifyContent = vertical ?? block;
		layout.alignItems = justify;
	}

	if ( ! container ) {
		const limit = column.lengths( 'containerWidth' );
		if ( limit && isLengths( limit ) ) {
			layout.contentWidth = limit;
			layout.contentPosition = {
				'flex-start': '0 auto',
				center: 'auto',
				'flex-end': 'auto 0',
			}[ column.get( 'containerHorizontalAlign' ) ?? 'flex-start' ];
		}
	}

	const align = column.choice( 'contentAlign', TEXT_ALIGN );
	const link = column.find(
		':scope > .stk-block-link, :scope > * > .stk-block-link'
	);
	const inner = children( column.inner, {
		...base( context ),
		align: align ? { ...context.align, ...align } : context.align,
		flush: horizontal,
	} );
	// Fremde Blöcke haben die Ausrichtung nur geerbt.
	const textAlign = column.inner.some(
		( raw ) => ! raw.blockName.startsWith( PREFIX )
	)
		? ( align ?? context.align )
		: undefined;

	const linked = linkAttributes( column, link, context );
	const attributes = {
		...common( column, {
			...base( context ),
			flush: true,
			ownMargin: true,
		} ),
		...rest,
		...layout,
		backgroundColor: styleBackgroundColor,
		backgroundColorHover: styleBackgroundColorHover,
		width,
		padding: same ?? undefined,
		...( same === null ? sideValues( column, padding, 'padding' ) : {} ),
		alignSelf: column.choice( 'columnAlign', FLEX_ALIGN ),
		textAlign,
		minHeight: nonEmpty(
			column.lengths( 'containerHeight' ),
			column.lengths( 'blockHeight' )
		),
		...linked,
		linkLabel: linked.linkUrl && linkLabel( link, inner ),
	};
	return { attributes, inner };
}

/**
 * @param {Reader}  column    Spalte.
 * @param {Context} context   Umgebung.
 * @param {Object}  [options] Breite und Abstand von den Spalten.
 * @return {Object} Knoten.
 */
function convertColumn( column, context, options ) {
	const { attributes, inner } = columnNode( column, context, options );
	attributes.order = options?.order;
	return finish( column, 'cf65/column', attributes, inner, context );
}

/**
 * Block mit einer einzigen Fläche: Hintergrund, Rahmen, Schatten und
 * Innenabstand als Panels, der Inhalt untereinander.
 *
 * @param {Reader}  block   Block.
 * @param {Context} context Umgebung.
 * @return {{attributes: Object, inner: Object[]}} Attribute und Inhalt.
 */
function surfaceNode( block, context ) {
	const boxed = block.attrs.hasContainer && ! block.attrs.hasBackground;
	const { attributes, inner } = columnNode( block, context );
	const {
		padding,
		paddingTop,
		paddingRight,
		paddingBottom,
		paddingLeft,
		backgroundColor,
		backgroundColorHover,
		justifyContent,
		innerGap,
		innerDirection,
		...rest
	} = attributes;
	delete rest.alignSelf;
	if ( innerDirection === 'row' ) {
		context.notes.push( {
			block: block.name,
			type: 'attribute',
			value: 'innerBlockOrientation',
		} );
	}
	return {
		attributes: {
			...rest,
			...common( block, context ),
			styleBackgroundColor:
				backgroundColor ?? ( boxed ? '#ffffff' : undefined ),
			styleBackgroundColorHover: backgroundColorHover,
			styleShadow:
				rest.styleShadow ??
				( boxed && block.attrs.containerShadow !== 'none'
					? '0px 4px 24px #0000000a'
					: undefined ),
			stylePaddingBlock: padding,
			stylePaddingInline: padding,
			stylePaddingTop: paddingTop,
			stylePaddingRight: paddingRight,
			stylePaddingBottom: paddingBottom,
			stylePaddingLeft: paddingLeft,
			verticalAlign: justifyContent,
			// Die Blöcke bringen ihre Abstände aus Stackable mit.
			gap: innerGap ?? { desktop: '0' },
		},
		inner,
	};
}

const CARD_IMAGE =
	/^(?:id|url|alt|width|height|imageHeight|objectFit|focal[XY]|zoom(?:Hover)?|imageFilter(?:Hover)?|overlay.+)$/;

/** Bauweise der Karte (Klasse `is-style-…`) → Lage des Bildes. */
const CARD_MEDIA = { horizontal: 'left', full: 'cover', faded: 'cover' };

/**
 * Karte: Bild und Inhalt stehen in Stackable im selben Block. Hier wird das
 * Bild zum ersten Block der Karte.
 *
 * @param {Reader}  block   Karte.
 * @param {Context} context Umgebung.
 * @return {Object} Knoten.
 */
function convertCard( block, context ) {
	const design = /(?:^|\s)is-style-([a-z0-9-]+)/.exec(
		block.attrs.className ?? ''
	)?.[ 1 ];
	const position = CARD_MEDIA[ design ] ?? 'top';
	// Vorgabe von Stackable, im Inhalt deshalb nicht gespeichert.
	block.attrs.hasContainer ??= true;

	const image = Object.fromEntries(
		Object.entries( convertImage( block, context ).attributes ).filter(
			( [ key ] ) => CARD_IMAGE.test( key )
		)
	);
	const width = block.lengths( 'imageWidth', 'px' );
	const { attributes, inner } = surfaceNode( block, context );
	if ( design === 'faded' ) {
		context.notes.push( {
			block: block.name,
			type: 'attribute',
			value: 'is-style-faded',
		} );
	}
	if ( image.url ) {
		if ( position === 'top' ) {
			image.imageHeight ??= { desktop: '300px' };
		} else {
			delete image.imageHeight;
		}
		inner.unshift( {
			name: 'cf65/image',
			attributes: compact( image ),
			inner: [],
		} );
	}
	return {
		name: 'cf65/card',
		attributes: {
			...attributes,
			mediaPosition: image.url ? position : undefined,
			mediaWidth:
				image.url && position === 'left'
					? ( width ?? { desktop: '250px' } )
					: undefined,
		},
		inner,
	};
}

/**
 * Boxen ohne eigenes Bild. Vorgaben unserer Blöcke, die Stackable nicht hat,
 * werden ausdrücklich zurückgesetzt.
 *
 * @param {string}  name                Name des Blocks.
 * @param {Object}  [options]
 * @param {boolean} [options.container] Container und zentrierter Inhalt sind
 *                                      die Vorgabe von Stackable.
 * @param {boolean} [options.align]     Der Block kann breiter sein als der Inhalt.
 * @param {boolean} [options.border]    Der Block hat ab Werk einen Rahmen.
 * @return {(block: Reader, context: Context) => Object} Konverter.
 */
const convertBox =
	( name, { container = true, align = false, border = false } = {} ) =>
	( block, context ) => {
		if ( container ) {
			block.attrs.hasContainer ??= true;
			block.attrs.contentAlign ??= 'center';
		}
		const width = align ? alignment( block ) : {};
		const { attributes, inner } = surfaceNode( block, context );
		const has = ( prefix ) =>
			Object.keys( attributes ).some(
				( key ) =>
					key.startsWith( prefix ) && attributes[ key ] !== undefined
			);
		return {
			name,
			attributes: {
				...attributes,
				align: width.align,
				contentWidth: width.limit && { desktop: width.limit },
				textAlign: attributes.textAlign ?? { desktop: 'left' },
				...( ! has( 'stylePadding' ) && {
					stylePaddingBlock: { desktop: '0' },
					stylePaddingInline: { desktop: '0' },
				} ),
				...( border &&
					! has( 'styleBorderWidth' ) && { styleBorderWidth: '0' } ),
			},
			inner,
		};
	};

/**
 * Preis: In Stackable drei Texte nebeneinander (Währung, Betrag, Rappen oder
 * Zeitraum). Anders aufgebaute Preise bleiben unverändert.
 *
 * @param {Reader}  block   Preis.
 * @param {Context} context Umgebung.
 * @return {Object|null} Knoten.
 */
/** Einzug der Blöcke unter „Icon mit Text“, fest in Stackable. */
const ICON_BOX_INDENT = { desktop: '64px' };

/** Übliche Blöcke der Icon-Box mit Innenabstand; bei anderen gilt der Rand. */
const PADDED = [ 'cf65/text', 'cf65/heading', 'cf65/subtitle' ];

function convertIconBox( block, context ) {
	const node = convertBox( 'cf65/icon-box', { container: false } )(
		block,
		context
	);
	if ( ! block.find( '.stk-block-icon-box__content' ) ) {
		return node;
	}
	for ( const { name, attributes } of node.inner ) {
		if (
			! name ||
			name === 'cf65/icon-label' ||
			attributes.stylePaddingInline ||
			attributes.stylePaddingLeft
		) {
			continue;
		}
		const padded = PADDED.includes( name );
		attributes[ padded ? 'stylePaddingLeft' : 'styleMarginLeft' ] ??=
			ICON_BOX_INDENT;
	}
	return node;
}

function convertPrice( block, context ) {
	if (
		block.inner.length !== 3 ||
		block.inner.some( ( raw ) => raw.blockName !== `${ PREFIX }text` )
	) {
		return null;
	}
	const [ currency, amount, rest ] = block.inner.map( ( raw ) => {
		const reader = new Reader( raw );
		// Abstand und Ausrichtung gibt der Preis vor.
		reader.get( 'contentAlign' );
		const node = convertText( reader, base( context ) );
		report( reader, context );
		return node.attributes;
	} );
	const cents = /^[.,]/.test( rest.content );
	block.get( 'innerBlockOrientation' );
	return {
		name: 'cf65/price',
		attributes: {
			...common( block, context ),
			...box( block, 'block', block.attrs.hasBackground ),
			currency: currency.content,
			amount: amount.content + ( cents ? rest.content : '' ),
			period: cents ? undefined : rest.content,
			textAlign:
				block.choice( 'contentAlign', TEXT_ALIGN ) ?? context.align,
			amountSize: amount.fontSize ?? { desktop: '56px' },
			currencyColor: currency.textColor,
			amountColor: amount.textColor,
			periodColor: cents ? undefined : rest.textColor,
		},
		inner: [],
	};
}

/* ------------------------------------------- Accordion, Tabs, Zeitleiste */

const SMALL_PADDING = { top: 16, right: 32, bottom: 16, left: 32 };

/**
 * Hinweis auf Einstellungen, die das Ziel nicht kennt.
 *
 * @param {Reader}   block   Block.
 * @param {Context}  context Umgebung.
 * @param {Object}   source  Umgewandelte Attribute.
 * @param {string[]} keys    Nicht übertragbare Attribute.
 * @param {string}   value   Bezeichnung im Hinweis.
 */
function lost( block, context, source, keys, value ) {
	if ( keys.some( ( key ) => source[ key ] !== undefined ) ) {
		context.notes.push( { block: block.name, type: 'attribute', value } );
	}
}

/**
 * Meldet auch eigenes CSS eines Teils, der im Ziel kein eigener Block ist.
 *
 * @param {Reader}  block   Teil.
 * @param {Context} context Umgebung.
 */
function reportPart( block, context ) {
	report( block, context );
	if ( block.customCss ) {
		context.notes.push( {
			block: block.name,
			type: 'attribute',
			value: 'customCss',
		} );
	}
}

/** Typografie, die Titel von Accordion, Tabs und Datum nicht haben. */
const TITLE_LOST = [
	'lineHeight',
	'letterSpacing',
	'textTransform',
	'fontFamily',
	'textColor2',
	'textShadow',
];

/**
 * Ersten Block mit diesem Namen suchen, auch verschachtelt.
 *
 * @param {Object[]} list Blöcke.
 * @param {string}   name Name ohne Präfix.
 * @return {Object|undefined} Block.
 */
function findRaw( list, name ) {
	for ( const raw of list ) {
		if ( raw.blockName === PREFIX + name ) {
			return raw;
		}
		const inner = findRaw( raw.innerBlocks ?? [], name );
		if ( inner ) {
			return inner;
		}
	}
	return undefined;
}

/**
 * Accordion: In Stackable ist jeder Eintrag ein eigener Block. Aufeinander
 * folgende fasst `mergeSiblings()` danach zusammen.
 *
 * @param {Reader}  block   Accordion.
 * @param {Context} context Umgebung.
 * @return {Object|null} Knoten.
 */
function convertAccordion( block, context ) {
	const [ head, body ] = block.inner;
	const titleRaw = findRaw( head ? [ head ] : [], 'heading' );
	if (
		block.inner.length !== 2 ||
		[ head, body ].some(
			( raw ) => raw.blockName !== `${ PREFIX }column`
		) ||
		! titleRaw
	) {
		return null;
	}
	const heading = new Reader( titleRaw );
	const { attributes: title } = convertText( heading, {
		...base( context ),
		flush: true,
	} );
	lost( heading, context, title, TITLE_LOST, 'typography' );
	reportPart( heading, context );

	const iconRaw = findRaw( [ head ], 'icon' );
	const icon = iconRaw && new Reader( iconRaw );
	const summary = new Reader( { ...head, innerBlocks: [] } );
	const small = /stk--container-small/.test( head.attrs?.className ?? '' );
	const ownPadding = ! isEmpty( head.attrs?.containerPadding );
	if ( head.attrs?.hasContainer && small && ! ownPadding ) {
		summary.attrs = {
			...summary.attrs,
			containerPadding: SMALL_PADDING,
		};
	}
	[ 'htmlTag', 'templateLock', 'columnSpacing' ].forEach( ( key ) =>
		summary.get( key )
	);
	const { attributes: bar } = columnNode( summary, base( context ) );
	reportPart( summary, context );

	const content = new Reader( body );
	const spacing = content.sides( 'columnSpacing', COLUMN_MARGIN );
	content.get( 'templateLock' );
	const { attributes: area, inner } = columnNode( content, base( context ), {
		spacing,
	} );
	lost(
		content,
		context,
		area,
		[ 'backgroundColor', 'styleShadow', 'styleBorderStyle', 'linkUrl' ],
		'Column'
	);
	reportPart( content, context );

	const boxed = head.attrs?.hasContainer;
	if ( ownPadding ) {
		lost( summary, context, bar, [ 'paddingTop' ], 'containerPadding' );
	}
	const own = plainSurface(
		block,
		context,
		/^style(?:Border|Shadow|BackgroundColor(?:Hover)?$|Padding)/
	);
	const panels = {
		...own,
		...Object.fromEntries(
			Object.entries( bar ).filter( ( [ key ] ) =>
				/^style(?:Border|Shadow)/.test( key )
			)
		),
	};
	const iconFirst =
		iconRaw &&
		findRaw( [ head ], 'icon-label' )?.innerBlocks?.[ 0 ] === iconRaw;
	const level = title.level ?? 4;
	const attributes = {
		...common( block, context ),
		exclusive: Boolean( block.get( 'onlyOnePanelOpen' ) ) || undefined,
		titleLevel: level,
		icon: icon ? iconName( icon, context ) : undefined,
		iconSize: icon?.lengths( 'iconSize' ) ?? { desktop: '16px' },
		iconColor: icon?.color( 'iconColor1' ) ?? '#a6a6a6',
		iconSide: iconFirst ? '-1' : undefined,
		titleSize: title.fontSize,
		titleWeight: title.fontWeight,
		titleColor: title.textColor,
		titleHoverColor: title.textColorHover,
		titleBackground:
			bar.backgroundColor ?? ( boxed ? '#ffffff' : undefined ),
		titleHoverBackground: bar.backgroundColorHover,
		dividerColor: 'transparent',
		contentPadding: area.padding,
		contentPaddingTop: area.paddingTop,
		contentPaddingRight: area.paddingRight,
		contentPaddingBottom: area.paddingBottom,
		contentPaddingLeft: area.paddingLeft,
		titlePadding:
			bar.padding ?? ( boxed ? { desktop: '16px' } : undefined ),
	};
	if ( icon ) {
		icon.get( 'contentAlign' );
		icon.get( 'linkHasLink' );
		reportPart( icon, context );
	}
	block.get( 'htmlTag' );
	return {
		name: 'cf65/accordion',
		attributes,
		inner: [
			{
				name: 'cf65/accordion-item',
				attributes: compact( {
					title: title.content,
					level,
					open: block.get( 'startOpen' ) ? true : undefined,
					...panels,
					...( boxed &&
						head.attrs.containerShadow !== 'none' &&
						! panels.styleShadow && {
							styleShadow: '0px 4px 24px #0000000a',
						} ),
				} ),
				inner,
			},
		],
	};
}

const TABS_ALIGN = {
	'flex-start': 'start',
	left: 'start',
	center: 'center',
	'flex-end': 'end',
	right: 'end',
};

/**
 * Tabs: Beschriftungen und Inhalte stehen in Stackable in zwei Blöcken.
 *
 * @param {Reader}  block   Tabs.
 * @param {Context} context Umgebung.
 * @return {Object|null} Knoten.
 */
function convertTabs( block, context ) {
	const raw = ( name ) =>
		block.inner.find( ( inner ) => inner.blockName === PREFIX + name );
	const [ labelsRaw, contentRaw ] = [
		raw( 'tab-labels' ),
		raw( 'tab-content' ),
	];
	const list = labelsRaw?.attrs?.tabLabels;
	const panels = contentRaw?.innerBlocks ?? [];
	if (
		block.inner.length !== 2 ||
		! contentRaw ||
		! Array.isArray( list ) ||
		! panels.length ||
		panels.some( ( inner ) => inner.blockName !== `${ PREFIX }column` )
	) {
		return null;
	}
	const labels = new Reader( labelsRaw );
	const content = new Reader( contentRaw );
	labels.get( 'tabLabels' );
	const reversed = block.inner[ 0 ] === contentRaw;
	if ( reversed ) {
		context.notes.push( {
			block: block.name,
			type: 'attribute',
			value: 'tab-labels',
		} );
	}
	if ( ! labels.attrs.showIcon ) {
		labels.get( 'icon' );
	}
	const type = typography( labels );
	lost( labels, context, type, TITLE_LOST, 'typography' );
	const active = Number( block.get( 'initialTabOpen' ) );
	const shadow = labels.get( 'blockShadow' );
	const width = labels.sides( 'tabBorderWidth' );
	labels.get( 'tabBorderType' );
	labels.get( 'tabBorderColor' );
	const indicator =
		labels.color( 'activeTabBorderColor' ) ??
		( labels.attrs.tabBorderColor && labels.attrs.tabBorderType
			? labels.color( 'tabBorderColor' )
			: undefined );
	if (
		width &&
		SIDES.some(
			( side ) =>
				side !== 'bottom' && ( width.desktop?.[ side ] ?? '0' ) !== '0'
		)
	) {
		context.notes.push( {
			block: labels.name,
			type: 'attribute',
			value: 'tabBorderWidth',
		} );
	}
	const padding = uniform( labels.sides( 'tabPadding' ) );
	if ( padding === null ) {
		context.notes.push( {
			block: labels.name,
			type: 'attribute',
			value: 'tabPadding',
		} );
	}
	const column = labels.lengths( 'columnGap' );

	let common1;
	const inner = panels.map( ( panel, i ) => {
		const reader = new Reader( panel );
		const { attributes, inner: nodes } = columnNode(
			reader,
			base( context ),
			{ spacing: reader.sides( 'columnSpacing', COLUMN_MARGIN ) }
		);
		const space = attributes.padding;
		const same =
			i === 0 || JSON.stringify( space ) === JSON.stringify( common1 );
		if ( i === 0 ) {
			common1 = space;
		}
		lost(
			reader,
			context,
			{ ...attributes, other: same ? undefined : true },
			[
				'paddingTop',
				'paddingRight',
				'paddingBottom',
				'paddingLeft',
				'other',
			],
			'padding'
		);
		lost(
			reader,
			context,
			attributes,
			[ 'styleShadow', 'styleBorderStyle', 'linkUrl' ],
			'Column'
		);
		[ 'templateLock', 'columnWidth' ].forEach( ( key ) =>
			reader.get( key )
		);
		reportPart( reader, context );
		return {
			name: 'cf65/tab',
			attributes: compact( {
				title: String( list[ i ]?.label ?? '' ),
				styleBackgroundColor:
					attributes.backgroundColor ??
					( panel.attrs?.hasContainer ? '#ffffff' : undefined ),
				styleBackgroundColorHover: attributes.backgroundColorHover,
			} ),
			inner: nodes,
		};
	} );
	const node = {
		name: 'cf65/tabs',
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
			orientation:
				block.get( 'tabOrientation' ) === 'vertical'
					? 'vertical'
					: undefined,
			activeTab:
				active > 1 && active <= panels.length ? active - 1 : undefined,
			tabsAlign: labels.choice( 'tabAlignment', TABS_ALIGN )?.desktop,
			tabFill: labels.get( 'fullWidth' ) ? '1 1 0%' : undefined,
			tabGap: column ?? { desktop: '12px' },
			tabPadding: padding ?? { desktop: '12px' },
			panelPadding: common1,
			tabSize: type.fontSize,
			tabWeight: type.fontWeight,
			tabColor: labels.color( 'tabTextColor1' ),
			tabHoverColor:
				labels.color( 'tabTextColor1Hover' ) ??
				labels.color( 'tabTextColorHover' ),
			activeColor: labels.color( 'activeTabTextColor' ),
			tabBackground: labels.color( 'tabBackgroundColor' ),
			tabHoverBackground: labels.color( 'tabBackgroundColorHover' ),
			activeBackground: labels.color( 'activeTabBackgroundColor' ),
			indicatorColor: indicator ?? 'transparent',
			borderColor: /^inset /.test( shadow ?? '' )
				? '#0000001a'
				: 'transparent',
		},
		inner,
	};
	reportPart( labels, context );
	reportPart( content, context );
	return node;
}

/**
 * Zeitleiste: In Stackable ist jeder Eintrag ein eigener Block, das Datum
 * steht neben der Linie. Hier steht es als Untertitel über dem Inhalt.
 *
 * @param {Reader}  block   Eintrag.
 * @param {Context} context Umgebung.
 * @return {Object} Knoten.
 */
function convertTimeline( block, context ) {
	const date = block.find( '.stk-block-timeline__date' );
	const type = typography( block );
	const inner = children(
		block.inner.flatMap( ( raw ) =>
			raw.blockName === `${ PREFIX }column` && isPlain( raw )
				? raw.innerBlocks
				: [ raw ]
		),
		base( context )
	);
	block.get( 'text' );
	block.get( 'timelineIsLast' );
	block.get( 'contentAlign' );
	const size = length( block.get( 'timelineDotSize' ) );
	const width = length( block.get( 'timelineThickness' ) );
	const marker = block.color( 'timelineAccentColor' ) ?? '#000000';
	return {
		name: 'cf65/timeline',
		attributes: {
			...common( block, context ),
			layout:
				block.get( 'timelinePosition' ) === 'left'
					? 'alternate'
					: undefined,
			lineColor: block.color( 'timelineBackgroundColor' ) ?? '#eeeeee',
			lineWidth: width ?? '3px',
			markerColor: marker,
			markerSize: size ?? '11px',
		},
		inner: [
			{
				name: 'cf65/timeline-item',
				attributes: {},
				inner: [
					...( date?.innerHTML.trim()
						? [
								{
									name: 'cf65/subtitle',
									attributes: compact( {
										content: date.innerHTML.trim(),
										...type,
									} ),
									inner: [],
								},
							]
						: [] ),
					...inner,
				],
			},
		],
	};
}

/**
 * Spalte ohne eigene Gestaltung, nur als Hülle um den Inhalt.
 *
 * @param {Object} raw Spalte.
 * @return {boolean} Ob sie entfallen kann.
 */
const isPlain = ( raw ) =>
	Object.keys( raw.attrs ?? {} ).every( ( key ) =>
		[ 'uniqueId', 'columnSpacing', 'templateLock' ].includes( key )
	);

/** Blöcke, deren Einträge in Stackable eigene Geschwister sind. */
const MERGED = [ 'cf65/accordion', 'cf65/timeline' ];

/**
 * Aufeinander folgende Accordions oder Einträge einer Zeitleiste mit
 * gleicher Gestaltung zu einem Block zusammenfassen.
 *
 * @param {Object[]} nodes Knoten.
 * @return {Object[]} Knoten.
 */
function mergeSiblings( nodes ) {
	const look = ( { attributes } ) =>
		JSON.stringify(
			Object.entries( attributes )
				.filter(
					( [ key ] ) =>
						! /^(?:styleMargin(?:Top|Bottom)|layout)$/.test( key )
				)
				.sort( ( [ a ], [ b ] ) => a.localeCompare( b ) )
		);
	const result = [];
	for ( const node of nodes.flatMap( ( item ) => item.list ?? item ) ) {
		const last = result.at( -1 );
		if (
			last &&
			MERGED.includes( node.name ) &&
			last.name === node.name &&
			! node.attributes.anchor &&
			look( last ) === look( node )
		) {
			last.inner.push( ...node.inner );
			const { styleMarginBottom } = last.attributes;
			if ( node.name === 'cf65/accordion' ) {
				last.attributes.gap ??= styleMarginBottom;
			}
			last.attributes = compact( {
				...last.attributes,
				layout: last.attributes.layout ?? node.attributes.layout,
				styleMarginBottom: node.attributes.styleMarginBottom,
			} );
		} else {
			result.push( node );
		}
	}
	return result;
}

/* ------------------------------------- Hinweis, Trennlinie, Fortschritt */

const NOTE_COLORS = {
	error: '#d9534f',
	warning: '#ffdd57',
	info: '#2091e1',
	success: '#40ba7b',
};

function convertNotification( block, context ) {
	block.attrs.hasContainer ??= true;
	const type = block.get( 'notificationType' ) || 'success';
	const colored = ! block.attrs.hasBackground;
	const { attributes, inner } = surfaceNode( block, context );
	const own = block.attrs.containerBackgroundColor;
	lost(
		block,
		context,
		attributes,
		[
			'minHeight',
			'linkUrl',
			'contentWidth',
			'styleBackgroundImage',
			'styleBackgroundColor2',
		],
		'Container'
	);
	const allowed = Object.fromEntries(
		Object.entries( attributes ).filter(
			( [ key ] ) =>
				key === 'className' ||
				key === 'anchor' ||
				/^(?:cf65|style)/.test( key )
		)
	);
	const closeSize = length( block.get( 'dismissibleSize' ) );
	const closeColor = block.color( 'dismissibleColor' );
	return {
		name: 'cf65/notification',
		attributes: {
			...allowed,
			type: NOTE_COLORS[ type ] ? type : 'success',
			showIcon: false,
			dismissible: block.attrs.isDismissible !== false,
			closeSize,
			closeColor,
			textColor: '#ffffff',
			styleBackgroundColor:
				own || ! colored
					? attributes.styleBackgroundColor
					: ( NOTE_COLORS[ type ] ?? NOTE_COLORS.success ),
			...( ! Object.keys( allowed ).some( ( key ) =>
				key.startsWith( 'styleBorderWidth' )
			) && { styleBorderWidth: '0' } ),
		},
		inner,
	};
}

const DIVIDER_ALIGN = { left: '0 auto', center: 'auto', right: 'auto 0' };

function convertDivider( block, context ) {
	const style = /is-style-(bar|dots|asterisks)/.exec(
		block.attrs.className ?? ''
	)?.[ 1 ];
	const dots = style === 'dots' || style === 'asterisks';
	const height = block.lengths( 'height' );
	// Die Trennlinie hat keinen Innenabstand, und der Browser gibt der Linie
	// von Stackable einen Rand von 0,5em.
	let space = block.sides( 'blockPadding' );
	if ( ! dots && ! context.flow ) {
		space = addSides( { desktop: { top: '8px', bottom: '8px' } }, space );
	}
	moveToMargin( block, space, context );
	let thickness = '1px';
	if ( dots ) {
		thickness = '8px';
	} else if ( style === 'bar' ) {
		thickness = '7px';
	}
	return {
		name: 'cf65/divider',
		attributes: {
			...common( block, context ),
			design: style,
			thickness: height?.desktop ?? thickness,
			color: block.color( 'color' ) ?? '#dddddd',
			width: block.lengths( 'width', '%' ) ?? {
				desktop: dots ? '10%' : '50%',
			},
			align: block.choice( 'contentAlign', DIVIDER_ALIGN ) ??
				( context.align &&
					Object.fromEntries(
						Object.entries( context.align ).map(
							( [ device, value ] ) => [
								device,
								DIVIDER_ALIGN[ value ],
							]
						)
					) ) ?? { desktop: 'auto' },
		},
		inner: [],
	};
}

/**
 * Fortschrittsbalken und -kreis. Dynamische Werte bleiben unverändert.
 *
 * @param {Reader}  block   Block.
 * @param {Context} context Umgebung.
 * @return {Object|null} Knoten.
 */
function convertProgress( block, context ) {
	const circle = block.name === `${ PREFIX }progress-circle`;
	const number = ( key, fallback ) => {
		const value = block.get( key );
		return isEmpty( value ) ? fallback : Number( value );
	};
	const value = number( 'progressValue', 50 );
	const max = number( 'progressMax', 100 );
	if ( ! Number.isFinite( value ) || ! ( max > 0 ) ) {
		return null;
	}
	const percent = Math.min(
		100,
		Math.max( 0, Math.round( ( value / max ) * 1000 ) / 10 )
	);
	const type = partTypography( block, context, '', 'label' );
	// Der Text in Stackable umfasst Bezeichnung und Prozentzahl.
	const styles = {
		...type.styles,
		...partTypography( block, context, '', 'value' ).styles,
	};
	const shown = block.get( 'showText' );
	const label = block.find( '.stk-progress-bar__text' )?.textContent.trim();
	const animate = block.get( 'progressAnimate' );
	block.get( 'progressAriaValueText' );
	block.get( 'text' );
	// Der Kreis kennt keinen Verlauf, er bleibt als Hinweis stehen.
	const gradient =
		! circle && block.get( 'progressColorType' ) === 'gradient';
	const attributes = {
		...common( block, context ),
		...styles,
		label: label || undefined,
		value: percent,
		showValue: shown !== false,
		animate: animate !== false,
		fillColor: block.color( 'progressColor1' ) ?? '#3498db',
		trackColor: block.color( 'progressBackgroundColor' ) ?? '#f0f0f0',
		textColor: type.color,
	};
	return {
		name: circle ? 'cf65/progress-circle' : 'cf65/progress-bar',
		attributes: circle
			? {
					...attributes,
					size: block.lengths( 'progressSize' ) ?? {
						desktop: '150px',
					},
					linecap: block.get( 'progressRounded' ) ? 'round' : 'butt',
				}
			: {
					...attributes,
					...( gradient && {
						fillColor2: block.color( 'progressColor2' ),
						fillAngle: `${ number(
							'progressColorGradientDirection',
							90
						) }deg`,
					} ),
					barHeight: {
						desktop:
							length( block.get( 'progressSize' ) ) ?? '32px',
					},
					barRadius:
						length( block.get( 'progressBorderRadius' ) ) ?? '0',
				},
		inner: [],
	};
}

/* ------------------------------ Zitat, Inhaltsverzeichnis, Countdown, Karte */

/**
 * Zitat: In Stackable ein Behälter mit Icon und Text nebeneinander. Unser
 * Zitat kennt kein Icon, deshalb zwei Spalten, die auch auf dem Handy
 * nebeneinander bleiben. Anders aufgebaute Zitate werden zur Karte.
 *
 * @param {Reader}  block   Zitat.
 * @param {Context} context Umgebung.
 * @return {Object} Knoten.
 */
function convertBlockquote( block, context ) {
	const card = convertBox( 'cf65/card', { container: false } )(
		block,
		context
	);
	const { attributes, inner } = card;
	const [ icon, text ] = inner;
	const size = icon?.attributes?.size;
	if (
		inner.length !== 2 ||
		icon.name !== 'cf65/icon' ||
		text.name !== 'cf65/text' ||
		! isLengths( size ) ||
		icon.attributes.stylePosition ||
		block.attrs.innerBlockOrientation ||
		attributes.linkUrl
	) {
		return card;
	}
	const padding = icon.attributes.shapePadding;
	const width = Object.fromEntries(
		Object.entries( size ).map( ( [ device, value ] ) => [
			device,
			[ value, padding, padding ].reduce( add ),
		] )
	);
	delete icon.attributes.styleMarginBottom;
	return {
		name: 'cf65/columns',
		attributes: {
			...Object.fromEntries(
				Object.entries( attributes ).filter( ( [ key ] ) =>
					/^(?:style|cf65|className$|anchor$|minHeight$)/.test( key )
				)
			),
			align: alignment( block ).align,
			gap: block.lengths( 'innerBlockColumnGap' ) ?? { desktop: '16px' },
			wrap: { desktop: 'nowrap' },
			verticalAlign: attributes.verticalAlign,
		},
		inner: [
			{
				name: 'cf65/column',
				// Ohne mobilen Wert wäre die Spalte dort 100 % breit.
				attributes: {
					width: {
						...width,
						mobile: width.mobile ?? width.tablet ?? width.desktop,
					},
				},
				inner: [ icon ],
			},
			{ name: 'cf65/column', attributes: {}, inner: [ text ] },
		],
	};
}

/**
 * Inhaltsverzeichnis: Die Einträge liest cf65 selbst aus den Überschriften.
 * Ausgeblendete oder umbenannte Einträge und Lücken bei den Ebenen kennt es
 * nicht.
 *
 * @param {Reader}  block   Inhaltsverzeichnis.
 * @param {Context} context Umgebung.
 * @return {Object} Knoten.
 */
function convertContents( block, context ) {
	const note = ( value ) =>
		context.notes.push( { block: block.name, type: 'attribute', value } );
	const levels = [ 1, 2, 3, 4, 5, 6 ].filter( ( level ) => {
		const key = `includeH${ level }`;
		block.get( key );
		return block.attrs[ key ] ?? level > 1;
	} );
	const own = levels.filter( ( level ) => level > 1 );
	const min = own[ 0 ] ?? 2;
	const max = own.at( -1 ) ?? 6;
	if ( own.length !== levels.length || own.length !== max - min + 1 ) {
		note( 'includeH…' );
	}
	const headings = block.get( 'headings' );
	if (
		Array.isArray( headings ) &&
		headings.some( ( item ) => item?.isExcluded || item?.customContent )
	) {
		note( 'headings' );
	}
	const shown = block.attrs.titleShow !== false;
	block.get( 'titleShow' );
	block.get( 'titleText' );
	const title = partTypography( block, context, 'title', 'title' );
	const links = partTypography( block, context, '', 'link' );
	return {
		name: 'cf65/table-of-contents',
		attributes: {
			...common( block, context ),
			showTitle: shown,
			title:
				block
					.find( '.stk-table-of-contents__title' )
					?.textContent.trim() || undefined,
			minLevel: min,
			maxLevel: max,
			indent: block.lengths( 'indentation' ),
			itemGap: block.lengths( 'rowGap' ),
			...title.styles,
			...links.styles,
			titleColor: title.color,
			linkColor: links.color,
			linkHoverColor: links.hover,
		},
		inner: [],
	};
}

/**
 * Typografie eines Textteils für `PartTypographyPanel`. Stackable stellt den
 * Attributen den Namen des Teils voran, z. B. `digitFontSize`.
 *
 * @param {Reader}  block   Block.
 * @param {Context} context Umgebung.
 * @param {string}  prefix  Name des Teils in Stackable, leer für den Block.
 * @param {string}  part    Name des Teils in cf65.
 * @return {{styles: Object, color: string|undefined, hover: string|undefined}} Attribute und Farben.
 */
function partTypography( block, context, prefix, part ) {
	const strip = ( key ) =>
		key.startsWith( prefix ) && /^[A-Z]/.test( key.slice( prefix.length ) )
			? key[ prefix.length ].toLowerCase() +
				key.slice( prefix.length + 1 )
			: null;
	const own = prefix
		? new Reader( {
				blockName: block.name,
				attrs: Object.fromEntries(
					Object.entries( block.attrs )
						.map( ( [ key, value ] ) => [ strip( key ), value ] )
						.filter( ( [ key ] ) => key )
				),
			} )
		: block;
	const type = typography( own );
	if ( prefix ) {
		own.used.forEach( ( key ) =>
			block.used.add( prefix + capital( key ) )
		);
		// Feste Zeilenhöhe in px: Der Teil hat dafür kein Feld.
		lost( block, context, own, [ 'customCss' ], `${ prefix }LineHeight` );
	}
	lost(
		block,
		context,
		type,
		[ 'textColor2', 'textShadow' ],
		prefix ? `${ prefix }TextColor2` : 'textColor2'
	);
	return {
		styles: {
			[ `${ part }Size` ]: type.fontSize,
			[ `${ part }Weight` ]: type.fontWeight,
			[ `${ part }Font` ]: type.fontFamily,
			[ `${ part }LineHeight` ]: type.lineHeight,
			[ `${ part }Spacing` ]: type.letterSpacing,
			[ `${ part }Transform` ]: type.textTransform,
		},
		color: type.textColor,
		hover: type.textColorHover,
	};
}

const COUNTDOWN_ALIGN = {
	left: 'start',
	'flex-start': 'start',
	center: 'center',
	right: 'end',
	'flex-end': 'end',
};

/** Beschriftungen, die cf65 selbst setzt. */
const COUNTDOWN_LABELS =
	/^(?:days?|hours?|minutes?|seconds?|tage?|stunden?|minuten?|sekunden?)$/i;

/**
 * Countdown mit festem Datum. Wiederkehrende bleiben unverändert.
 *
 * @param {Reader}  block   Countdown.
 * @param {Context} context Umgebung.
 * @return {Object|null} Knoten.
 */
function convertCountdown( block, context ) {
	const data = ( name ) =>
		block.root?.getAttribute( `data-stk-countdown-${ name }` ) || '';
	const date = data( 'date' );
	if (
		data( 'type' ) === 'recurring' ||
		! /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test( date )
	) {
		return null;
	}
	const note = ( value ) =>
		context.notes.push( { block: block.name, type: 'attribute', value } );
	if ( data( 'timezone' ) ) {
		// cf65 rechnet mit der Zeitzone der Website.
		note( 'timezone' );
	}
	const labels = [
		...( block.root?.querySelectorAll( '.stk-block-countdown__label' ) ??
			[] ),
	].map( ( label ) => label.textContent.trim() );
	if (
		labels.some( ( label ) => label && ! COUNTDOWN_LABELS.test( label ) )
	) {
		note( 'label' );
	}
	const show = ( key ) => {
		block.get( key );
		return block.attrs[ key ] !== false;
	};
	const action = data( 'action' );
	const container = Boolean( block.get( 'hasContainer' ) );
	const padding = uniform(
		block.sides(
			'containerPadding',
			container ? CONTAINER_PADDING : undefined
		)
	);
	if ( padding === null ) {
		note( 'containerPadding' );
	}
	const align =
		COUNTDOWN_ALIGN[ block.get( 'contentAlignment' ) ] ??
		COUNTDOWN_ALIGN[ block.get( 'contentAlign' ) ];
	const digits = partTypography( block, context, 'digit', 'number' );
	const label = partTypography( block, context, 'label', 'label' );
	return {
		name: 'cf65/countdown',
		attributes: {
			...common( block, context ),
			date,
			showDays: show( 'dayShow' ),
			showHours: show( 'hourShow' ),
			showMinutes: show( 'minuteShow' ),
			showSeconds: show( 'secondShow' ),
			expiry: { showMessage: 'text', hide: 'hide' }[ action ] ?? 'zero',
			expiredText:
				( action === 'showMessage' &&
					block
						.find( '.stk-block-countdown__message' )
						?.textContent.trim() ) ||
				undefined,
			align: align ?? 'center',
			gap: block.lengths( 'boxGap' ) ?? { desktop: '16px' },
			boxPadding: container ? ( padding ?? undefined ) : { desktop: '0' },
			boxRadius: length( block.get( 'containerBorderRadius' ) ),
			boxBackground: container
				? ( block.color( 'containerBackgroundColor' ) ?? '#ffffff' )
				: 'transparent',
			...digits.styles,
			...label.styles,
			numberSize: digits.styles.numberSize ?? { desktop: '40px' },
			numberColor: digits.color,
			labelColor: label.color,
		},
		inner: [],
	};
}

/** Bedienelemente von Google Maps, die es bei OpenStreetMap nicht gibt. */
const GOOGLE_CONTROLS = [
	'usesApiKey',
	'showZoomButtons',
	'showMapTypeButtons',
	'showStreetViewButton',
	'showFullScreenButton',
	'showMarker',
];

/**
 * Karte: nur mit gespeicherten Koordinaten. Ist bloss eine Adresse
 * eingetragen, müsste sie erst bei einem Dienst nachgeschlagen werden.
 *
 * @param {Reader}  block   Karte.
 * @param {Context} context Umgebung.
 * @return {Object|null} Knoten.
 */
function convertMap( block, context ) {
	const { usesApiKey, location } = block.attrs;
	const lat = Number( location?.lat ?? NaN );
	const lng = Number( location?.lng ?? NaN );
	if (
		! usesApiKey ||
		! ( Math.abs( lat ) <= 90 ) ||
		! ( Math.abs( lng ) <= 180 )
	) {
		return null;
	}
	block.get( 'location' );
	GOOGLE_CONTROLS.forEach( ( key ) => block.get( key ) );
	const zoom = Number( block.get( 'zoom' ) ?? 12 );
	return {
		name: 'cf65/map',
		attributes: {
			...common( block, context ),
			lat,
			lng,
			zoom: Number.isFinite( zoom )
				? Math.min( 19, Math.max( 1, Math.round( zoom ) ) )
				: undefined,
			address: block.get( 'address' ),
			height: block.lengths( 'height' ) ?? { desktop: '350px' },
		},
		inner: [],
	};
}

const VERTICAL_ALIGN = {
	'flex-start': 'flex-start',
	center: 'center',
	'flex-end': 'flex-end',
};

/** Fläche eines Blocks: Hintergrund, Rahmen, Ecken, Schatten, Farbschicht. */
const SURFACE =
	/^(?:style(?:Background|Border|Shadow|Overlay|Overflow).*|cf65BackgroundVideo)$/;

/**
 * Der Hero hat eine eigene Farbschicht (`overlay…` statt `styleOverlay…`).
 *
 * @param {Object} attributes Attribute.
 * @return {Object} Attribute mit den Namen des Heros.
 */
const heroOverlay = ( attributes ) =>
	Object.fromEntries(
		Object.entries( attributes ).map( ( [ key, value ] ) => [
			key.replace( /^styleOverlay/, 'overlay' ),
			value,
		] )
	);

/**
 * Hero: Meist ist der Container der ganze Abschnitt. Mit zusätzlichem
 * Hintergrund liegt er als Box darin.
 *
 * @param {Reader}  block   Hero.
 * @param {Context} context Umgebung.
 * @return {Object} Knoten.
 */
function convertHero( block, context ) {
	// Vorgaben von Stackable, im Inhalt deshalb nicht gespeichert.
	block.attrs.hasContainer ??= true;
	block.attrs.contentAlign ??= 'center';
	const { hasBackground, hasContainer } = block.attrs;
	if ( hasContainer ) {
		block.attrs.containerHeight ??= 500;
	}
	const boxed = Boolean( hasBackground && hasContainer );
	const { align, limit } = alignment( block );
	const { attributes, inner } = columnNode( block, context );
	const {
		padding,
		paddingTop,
		paddingRight,
		paddingBottom,
		paddingLeft,
		backgroundColor,
		backgroundColorHover,
		justifyContent,
		innerGap,
		innerDirection,
		minHeight,
		...rest
	} = attributes;
	delete rest.alignSelf;
	if ( innerDirection === 'row' ) {
		context.notes.push( {
			block: block.name,
			type: 'attribute',
			value: 'innerBlockOrientation',
		} );
	}
	const vertical =
		block.choice( 'containerVerticalAlign', VERTICAL_ALIGN ) ??
		( Object.values( justifyContent ?? {} ).every(
			( value ) => VERTICAL_ALIGN[ value ]
		)
			? justifyContent
			: undefined );

	const white = ( color1 ) =>
		color1 ?? ( hasContainer ? '#ffffff' : undefined );
	const shadow = ( own ) =>
		own ??
		( hasContainer && block.attrs.containerShadow !== 'none'
			? '0px 4px 24px #0000000a'
			: undefined );
	const result = {
		...common( block, context ),
		align,
		verticalAlign: vertical,
		// Die Blöcke bringen ihre Abstände aus Stackable mit.
		gap: innerGap ?? { desktop: '0' },
		contentWidth: { desktop: limit ?? '100%' },
	};
	if ( ! boxed ) {
		return {
			name: 'cf65/hero',
			attributes: heroOverlay( {
				...rest,
				...result,
				minHeight: minHeight ?? { desktop: '0' },
				styleBackgroundColor: white( backgroundColor ),
				styleBackgroundColorHover: backgroundColorHover,
				styleShadow: shadow( rest.styleShadow ),
				stylePaddingBlock:
					padding ?? ( paddingTop ? undefined : { desktop: '0' } ),
				stylePaddingInline:
					padding ?? ( paddingTop ? undefined : { desktop: '0' } ),
				stylePaddingTop: paddingTop,
				stylePaddingRight: paddingRight,
				stylePaddingBottom: paddingBottom,
				stylePaddingLeft: paddingLeft,
			} ),
			inner,
		};
	}

	// Abschnitt mit eigenem Hintergrund und einer Box darin.
	const outer = box( block, 'block', true );
	const content = box( block, 'container', true );
	const target = '& > .cf65-hero__inner';
	block.cssEach( target, 'min-height', block.lengths( 'containerHeight' ) );
	block.css( target, 'justify-content', vertical?.desktop ?? 'center' );
	if ( content.styleBackgroundImage || content.styleBackgroundColor2 ) {
		context.notes.push( {
			block: block.name,
			type: 'attribute',
			value: content.styleBackgroundImage
				? 'containerBackgroundMediaUrl'
				: 'containerBackgroundColor',
		} );
	}
	const radii = Object.fromEntries(
		[ '', 'TopLeft', 'TopRight', 'BottomRight', 'BottomLeft' ].map(
			( corner ) => [
				`contentBorderRadius${ corner }`,
				content[ `styleBorderRadius${ corner }` ],
			]
		)
	);
	const sides = Object.fromEntries(
		SIDES.map( capital ).map( ( side ) => [
			`contentBorderWidth${ side }`,
			content[ `styleBorderWidth${ side }` ],
		] )
	);
	return {
		name: 'cf65/hero',
		attributes: heroOverlay( {
			...Object.fromEntries(
				Object.entries( rest ).filter(
					( [ key ] ) => ! SURFACE.test( key )
				)
			),
			...result,
			...outer,
			...paddingPanels(
				block,
				block.sides( 'blockPadding', BACKGROUND_PADDING )
			),
			...axisValues(
				block,
				block.sides( 'containerPadding', CONTAINER_PADDING ),
				'contentPadding',
				target
			),
			...radii,
			...sides,
			minHeight: block.lengths( 'blockHeight' ) ?? { desktop: '0' },
			contentWidth:
				block.lengths( 'containerWidth' ) ?? result.contentWidth,
			horizontalAlign: block.choice(
				'containerHorizontalAlign',
				VERTICAL_ALIGN
			),
			contentBackground: white( content.styleBackgroundColor ),
			contentBackgroundHover: content.styleBackgroundColorHover,
			contentBorderStyle: content.styleBorderStyle,
			contentBorderColor: content.styleBorderColor,
			contentBorderWidth: content.styleBorderWidth && {
				desktop: content.styleBorderWidth,
			},
			contentShadow: shadow( content.styleShadow ),
			contentShadowHover: content.styleShadowHover,
		} ),
		inner,
	};
}

/**
 * Link eines Blocks als `linkUrl` und `linkNewTab`. Adressen, die cf65 nicht
 * ausgibt, werden gemeldet.
 *
 * @param {Reader}       block   Block.
 * @param {Element|null} link    Link-Element.
 * @param {Context}      context Umgebung.
 * @return {Object} Attribute.
 */
function linkAttributes( block, link, context ) {
	const href = link?.getAttribute( 'href' );
	if ( ! href ) {
		return {};
	}
	if ( sanitizeUrl( href ) === null ) {
		context.notes.push( { block: block.name, type: 'link', value: href } );
		return {};
	}
	return {
		linkUrl: href,
		linkNewTab:
			link.getAttribute( 'target' ) === '_blank' ? true : undefined,
	};
}

/**
 * Beschriftung eines Links ohne eigenen Text: Titel des Links, sonst die
 * erste Überschrift, der erste Text oder der erste Button der Spalte.
 *
 * @param {Element}  link  Link-Element.
 * @param {Object[]} inner Umgewandelter Inhalt.
 * @return {string|undefined} Text ohne Formatierung.
 */
function linkLabel( link, inner ) {
	const own =
		link.getAttribute( 'aria-label' ) || link.getAttribute( 'title' );
	const all = [];
	const collect = ( nodes ) =>
		nodes.forEach( ( node ) => {
			all.push( node );
			collect( node.inner ?? [] );
		} );
	collect( inner );
	const text = ( name ) => {
		for ( const node of all ) {
			if ( node.name === name && node.attributes.content ) {
				const holder = link.ownerDocument.createElement( 'div' );
				holder.innerHTML = node.attributes.content;
				const value = holder.textContent.replace( /\s+/g, ' ' ).trim();
				if ( value ) {
					return value;
				}
			}
		}
		return undefined;
	};
	return (
		own?.trim() ||
		text( 'cf65/heading' ) ||
		text( 'cf65/text' ) ||
		text( 'cf65/button' )
	);
}

/* ----------------------------------------------------------------- Inhalt */

// * Schrift, Textfarbe, Verlauf und Textschatten.
/**
 * Farbe aus einer Klasse wie `has-palette-color-8-color`, wenn kein Wert
 * gespeichert ist.
 *
 * @param {Reader} block Block.
 * @return {string|undefined} Farbe.
 */
function classColor( block ) {
	const [ , theme, slug ] =
		/^has-(?:palette-color-(\d+)|([a-z0-9-]+))-color$/.exec(
			block.get( 'textColorClass' ) ?? ''
		) ?? [];
	if ( theme ) {
		return `var(--theme-palette-color-${ theme })`;
	}
	return slug && `var(--wp--preset--color--${ slug })`;
}

function typography( block ) {
	const fallback = classColor( block );
	const transform = block.get( 'textTransform' );
	const gradient = block.get( 'textColorType' ) === 'gradient';
	const angle = Number( block.get( 'textGradientDirection' ) );
	return {
		fontSize: textSize( block ),
		fontWeight: fontWeight( block ),
		textColor: block.color( 'textColor1' ) ?? fallback,
		textColorHover: block.color( 'textColor1Hover' ),
		textColor2: gradient ? block.color( 'textColor2' ) : undefined,
		textGradientAngle:
			gradient && Number.isFinite( angle ) ? `${ angle }deg` : undefined,
		textShadow: block.clean(
			'textShadow',
			sanitizeShadow( block.get( 'textShadow' ) ) ?? undefined
		),
		lineHeight: lineHeight( block ),
		letterSpacing: letterSpacing( block ),
		textTransform: block.clean(
			'textTransform',
			[ 'uppercase', 'lowercase', 'capitalize', 'none' ].find(
				( value ) => value === transform
			)
		),
		fontFamily: block.clean(
			'fontFamily',
			FONTS[ block.get( 'fontFamily' ) ]
		),
	};
}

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
		...typography( block ),
	};
	return { name, attributes, inner: [] };
}

/**
 * Schriftgrösse. Über 50px begrenzt Stackable sie auf Tablet und Handy auf
 * diesen Wert, solange dort keine eigene steht.
 *
 * @param {Reader} block Block.
 * @return {Object|undefined} Grösse pro Gerät.
 */
function textSize( block ) {
	const size = block.lengths( 'fontSize' );
	return ! size?.tablet &&
		/px$/.test( size?.desktop ?? '' ) &&
		parseFloat( size.desktop ) > 50
		? { desktop: size.desktop, tablet: '50px', ...size }
		: size;
}

/** Schriftgrössen der Überschriften in Blocksy. */
const BLOCKSY_SIZES = { h1: 40, h2: 35, h3: 30, h4: 25, h5: 20, h6: 16 };

/**
 * Schrift einer Überschrift, die in cf65 kein eigenes Element mehr ist und die
 * Gestaltung des Themes deshalb verliert.
 *
 * @param {{attrs: Object}} block   Überschrift.
 * @param {Context}         context Umgebung.
 * @return {Object} Attribute; leer bei anderen Themes.
 */
function themeHeading( block, context ) {
	const size = BLOCKSY_SIZES[ block.attrs.textTag ?? 'h4' ];
	return context.blocksy && size
		? {
				fontSize: { desktop: `${ size }px` },
				fontWeight: '700',
				lineHeight: { desktop: '1.5' },
			}
		: {};
}

function convertSubtitle( block, context ) {
	const node = convertText( block, context );
	// Unser Untertitel hat eigene Vorgaben, der von Stackable nicht.
	return {
		...node,
		name: 'cf65/subtitle',
		attributes: {
			...node.attributes,
			textTransform: node.attributes.textTransform ?? 'none',
			letterSpacing: node.attributes.letterSpacing ?? '0',
		},
	};
}

/**
 * Rahmen, Ecken, Schatten, Verlauf und Hover-Effekt von Button und Icon-Button.
 *
 * @param {Reader}  block   Block.
 * @param {string}  target  Selektor des Links für eigenes CSS.
 * @param {boolean} [ghost] Stil „Ghost“: nur Rahmen, ohne Fläche.
 * @return {Object} Attribute.
 */
function buttonBox( block, target, ghost = false ) {
	const background = block.color( 'buttonBackgroundColor' );
	const gradient = block.get( 'buttonBackgroundColorType' ) === 'gradient';
	const second = block.color( 'buttonBackgroundColor2' );
	const angle = Number( block.get( 'buttonBackgroundGradientDirection' ) );
	const type =
		block.get( 'buttonBorderType' ) ?? ( ghost ? 'solid' : undefined );
	const width = block.sides( 'buttonBorderWidth', {
		desktop: ghost ? '2px' : '1px',
	} );
	const borderColor = block.color( 'buttonBorderColor' );
	const border =
		type && type !== 'none'
			? {
					borderStyle: type,
					borderColor:
						borderColor ??
						( ghost ? background : undefined ) ??
						'currentcolor',
					...( uniform( width )
						? { borderWidth: uniform( width ) }
						: sideValues( block, width, 'borderWidth', {
								property: ( side ) => `border-${ side }-width`,
								target,
							} ) ),
				}
			: {};
	const corners = radius( block, 'button' );

	const effect = block.get( 'buttonHoverEffect' );
	const lift = {
		lift: 'translateY(-4px)',
		'lift-more': 'translateY(-8px)',
	}[ effect ];
	if ( ! lift && effect !== 'darken' ) {
		block.clean( 'buttonHoverEffect', undefined );
	}

	const shadowOf = ( key ) =>
		block.clean( key, sanitizeShadow( block.get( key ) ) ?? undefined );

	return {
		borderRadius: corners.value ?? ( corners.css ? undefined : '0' ),
		...cornerValues( corners, 'borderRadius' ),
		...border,
		borderColorHover: block.color( 'buttonBorderColorHover' ),
		shadow: shadowOf( 'buttonShadow' ),
		shadowHover: shadowOf( 'buttonShadowHover' ),
		hoverEffect: lift,
		backgroundColor: ghost ? 'transparent' : ( background ?? '#008de4' ),
		backgroundColorHover: block.color( 'buttonBackgroundColorHover' ),
		backgroundColor2: gradient && ! ghost ? second : undefined,
		backgroundAngle:
			gradient && ! ghost && Number.isFinite( angle )
				? `${ angle }deg`
				: undefined,
	};
}

const hasRadius = ( block ) =>
	! isEmpty( block.attrs.buttonBorderRadius2 ) ||
	length( block.attrs.buttonBorderRadius ) !== undefined;

/**
 * Stackable zeichnet den Rahmen in den Button hinein, bei uns liegt er aussen
 * um den Innenabstand.
 *
 * @param {Object}           padding Seiten pro Gerät.
 * @param {Object|undefined} border  Rahmenbreite pro Gerät.
 * @return {Object} Innenabstand ohne den Rahmen.
 */
function withoutBorder( padding, border ) {
	const width = parseFloat( border?.desktop );
	if ( ! width || Object.keys( border ).length > 1 ) {
		return padding;
	}
	const inner = ( value ) =>
		/^[0-9.]+px$/.test( value )
			? length( Math.max( parseFloat( value ) - width, 0 ) )
			: value;
	return Object.fromEntries(
		Object.entries( padding ).map( ( [ device, sides ] ) => [
			device,
			Object.fromEntries(
				Object.entries( sides ).map( ( [ side, value ] ) => [
					side,
					inner( value ),
				] )
			),
		] )
	);
}

function convertButton( block, context ) {
	const themeColor = classColor( block );
	const link = block.find( 'a.stk-button, a.stk-link, button.stk-button' );
	const text = block.find( '.stk-button__inner-text' );
	const ghost = /\bis-style-ghost\b/.test( block.attrs.className ?? '' );
	const isLink = /\bis-style-link\b/.test( block.attrs.className ?? '' );

	const LINK = '.cf65-button__link';
	const background = block.color( 'buttonBackgroundColor' );
	const own = block.sides( 'buttonPadding' );
	const padding = {
		...own,
		// Seiten ohne Angabe haben die Vorgabe von Stackable.
		desktop: {
			top: '12px',
			right: '16px',
			bottom: '12px',
			left: '16px',
			...compact( own?.desktop ?? {} ),
		},
	};
	block.get( 'blockPadding' );
	const frame = buttonBox( block, LINK, ghost );
	if ( context.blocksy && ! hasRadius( block ) ) {
		frame.borderRadius = '3px';
	}
	// Farben des Icons im Button: ohne Icon wirkungslos.
	const colors = {
		iconColor: block.color( 'iconColor1' ),
		iconColorHover: block.color( 'iconColor1Hover' ),
	};
	const icon = block.get( 'icon' ) ? iconName( block, context ) : undefined;
	if ( block.get( 'icon' ) && ! icon ) {
		context.notes.push( { block: block.name, type: 'buttonIcon' } );
	}
	const iconRight = block.get( 'iconPosition' ) === 'right';
	const iconSize = block.lengths( 'iconSize' );
	const iconGap = length( block.get( 'iconGap' ) );
	const fullWidth = block.get( 'buttonFullWidth' ) === true;
	if ( fullWidth && context.inGroup ) {
		block.css( '&', 'flex-basis', '100%' );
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
		fontSize:
			block.lengths( 'fontSize' ) ??
			( context.blocksy ? { desktop: '15px' } : undefined ),
		fontWeight: fontWeight( block ),
		textTransform: block.clean(
			'textTransform',
			[ 'uppercase', 'lowercase', 'capitalize', 'none' ].find(
				( value ) => value === block.get( 'textTransform' )
			)
		),
		...axisValues(
			block,
			withoutBorder( padding, frame.borderWidth ),
			'padding',
			LINK
		),
		...frame,
		width: fullWidth ? { desktop: '100%' } : undefined,
		...( icon && {
			icon,
			iconPosition: iconRight ? 'row-reverse' : undefined,
			iconSize,
			iconGap,
			...colors,
		} ),
		textColor:
			block.color( 'textColor1' ) ??
			themeColor ??
			( ghost ? background : undefined ),
		textColorHover: block.color( 'textColor1Hover' ),
	};
	if ( isLink ) {
		// Stil „Link“: nur Text in der Farbe der Links, ohne Fläche.
		Object.assign( attributes, {
			paddingBlock: { desktop: '0' },
			paddingInline: { desktop: '0' },
			backgroundColor: 'transparent',
			backgroundColorHover: undefined,
			backgroundColor2: undefined,
			textColor:
				attributes.textColor ??
				( context.blocksy
					? 'var(--theme-link-initial-color)'
					: 'currentcolor' ),
		} );
	}
	return { name: 'cf65/button', attributes, inner: [] };
}

/**
 * Zählt einen Innenabstand zum Aussenabstand des Blocks.
 *
 * @param {Reader}           block   Block.
 * @param {Object|undefined} padding Seiten pro Gerät.
 * @param {Context}          context Umgebung.
 */
function moveToMargin( block, padding, context ) {
	if ( ! padding ) {
		return;
	}
	const margin = block.sides( 'blockMargin' );
	const own = { ...block.attrs };
	DEVICES.forEach( ( device ) => {
		const values = addSides( margin, padding )[ device ];
		if ( values ) {
			own[ deviceKey( 'blockMargin', device ) ] = {
				...values,
				// Der Abstand unten hat sonst einen Standardwert.
				bottom:
					margin?.[ device ]?.bottom === undefined &&
					! context.last &&
					! context.flush
						? add(
								BLOCK_MARGIN[ device ] ?? BLOCK_MARGIN.desktop,
								padding[ device ]?.bottom
							)
						: values.bottom,
			};
		}
	} );
	block.attrs = own;
}

function convertButtonGroup( block, context ) {
	const align = block.choice( 'contentAlign', TEXT_ALIGN ) ?? context.align;
	const standard = { desktop: context.blocksy ? '24px' : '12px' };
	const gap = block.lengths( 'columnGap' ) ?? standard;
	// Ohne Hintergrund wirkt der Innenabstand wie ein Aussenabstand.
	const padding = block.sides( 'blockPadding' );
	if ( ! block.attrs.hasBackground ) {
		moveToMargin( block, padding, context );
	}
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
		attributes: {
			...common( block, context ),
			gap,
			rowGap:
				block.lengths( 'rowGap' ) ??
				( gap === standard ? undefined : standard ),
			justify,
		},
		inner: children( block.inner, {
			...base( context ),
			flush: true,
			inGroup: true,
		} ),
	};
}

/**
 * @param {string} attr Attribut des Bildes.
 * @return {string[]} Erlaubte Werte.
 */
const imageValues = ( attr ) =>
	imageMetadata.supports.cf65.styles.find( ( entry ) => entry.attr === attr )
		.values;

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
	const corners = radius( block, 'image' );
	const { styleBackgroundImage, ...frame } = box( block, 'block', padded );
	if ( styleBackgroundImage ) {
		// Ein Bild hat kein Hintergrundbild.
		block.clean( 'blockBackgroundMediaUrl', undefined );
		for ( const key of Object.keys( frame ) ) {
			if ( /^style(?:Background(?!Color)|Overlay)/.test( key ) ) {
				delete frame[ key ];
			}
		}
	}
	Object.assign(
		frame,
		paddingPanels(
			block,
			block.sides(
				'blockPadding',
				padded ? BACKGROUND_PADDING : undefined
			) ?? {}
		)
	);
	const number = ( key ) => {
		const value = block.get( key );
		return value !== undefined && Number.isFinite( Number( value ) )
			? String( value )
			: undefined;
	};
	// Fester Wert aus der Auswahl; sonst bleibt er in der Liste der
	// nicht übertragenen Einstellungen.
	const option = ( attr, key ) => {
		const value = block.get( key );
		if ( value === undefined || imageValues( attr ).includes( value ) ) {
			return value;
		}
		block.clean( key, undefined );
		return undefined;
	};
	const checked = ( key, sanitize ) =>
		block.clean( key, sanitize( block.get( key ) ) ?? undefined );
	const focal = ( axis ) => {
		const values = Object.fromEntries(
			DEVICES.map( ( device ) => {
				const point = block.get(
					`imageFocalPoint${ device === 'desktop' ? '' : capital( device ) }`
				);
				return [
					device,
					Number.isFinite( point?.[ axis ] )
						? `${ Math.round( point[ axis ] * 100 ) }%`
						: undefined,
				];
			} )
		);
		const set = compact( values );
		return Object.keys( set ).length ? set : undefined;
	};
	const overlay = block.color( 'imageOverlayColor' );
	const gradient = block.get( 'imageOverlayColorType' ) === 'gradient';
	const second = block.color( 'imageOverlayColor2' );
	const angle = number( 'imageOverlayGradientDirection' );
	const overlayOpacity = number( 'imageOverlayOpacity' );

	block.get( 'imageAlt' );
	block.get( 'imageSize' );
	const circle = block.get( 'imageShape' ) === 'circle';
	if ( ! circle ) {
		block.clean( 'imageShape', undefined );
	}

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
			imageWidth: block.lengths( 'imageWidth', '%' ),
			imageHeight: height,
			objectFit: option( 'objectFit', 'imageFit' ),
			focalX: focal( 'x' ),
			focalY: focal( 'y' ),
			zoom: number( 'imageZoom' ),
			zoomHover: number( 'imageZoomHover' ),
			borderRadius: corners.value ?? ( circle ? '50%' : undefined ),
			...cornerValues( corners, 'borderRadius' ),
			imageShadow: checked( 'imageShadow', sanitizeShadow ),
			imageShadowHover: checked( 'imageShadowHover', sanitizeShadow ),
			imageFilter: checked( 'imageFilter', sanitizeFilter ),
			imageFilterHover: checked( 'imageFilterHover', sanitizeFilter ),
			overlayColor: overlay,
			overlayColorHover: block.color( 'imageOverlayColorHover' ),
			overlayColor2: gradient ? second : undefined,
			overlayAngle: gradient && angle ? `${ angle }deg` : undefined,
			overlayOpacity: overlay ? ( overlayOpacity ?? '0.3' ) : undefined,
			overlayOpacityHover: number( 'imageOverlayOpacityHover' ),
			overlayBlend: option( 'overlayBlend', 'imageOverlayBlendMode' ),
			lightbox: block.get( 'imageHasLightbox' ) === true || undefined,
			...linkAttributes( block, block.find( 'a:has( img )' ), context ),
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

/**
 * Farbe des Icons. Ohne Angabe zeigt Stackable die Farbe aus dem SVG, unsere
 * eigenen Icons sind einfarbig und brauchen sie als Einstellung.
 *
 * @param {Reader} block Icon.
 * @return {string} Farbe.
 */
function iconColor( block ) {
	const svg = String(
		block.attrs.icon ??
			block.find( '.stk--inner-svg > svg:last-of-type' )?.outerHTML ??
			''
	);
	const fills = [ ...svg.matchAll( /\bfill\s*[:=]\s*["']?([^"';>]+)/g ) ]
		.map( ( [ , value ] ) => color( value.trim() ) )
		.filter(
			( value ) =>
				value && ! /^(?:currentcolor|transparent)$/i.test( value )
		);
	return block.color( 'iconColor1' ) ?? fills[ 0 ] ?? '#a6a6a6';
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

// * Drehung und Deckkraft des Icons, normal und bei Hover.
function iconEffects( block ) {
	const number = ( key, format ) => {
		const value = block.get( key );
		return value !== undefined &&
			value !== '' &&
			Number.isFinite( Number( value ) )
			? format( Number( value ) )
			: block.clean( key, undefined );
	};
	const angle = ( value ) => `${ value }deg`;
	return {
		iconRotate: number( 'iconRotation', angle ),
		iconRotateHover: number( 'iconRotationHover', angle ),
		iconOpacity: number( 'iconOpacity', String ),
		iconOpacityHover: number( 'iconOpacityHover', String ),
	};
}

// * Umriss der Form; Stackable zeigt ihn nur, wenn alle vier Seiten breit sind.
function iconOutline( block ) {
	const width = block.sides( 'shapeOutlineWidth' );
	const colors = {
		shapeBorderColor: block.color( 'shapeOutlineColor' ),
		shapeBorderColorHover: block.color( 'shapeOutlineColorHover' ),
	};
	const visible =
		width &&
		SIDES.every( ( side ) => parseFloat( width.desktop?.[ side ] ) > 0 );
	if ( ! visible ) {
		return {};
	}
	const same = uniform( width );
	return {
		shapeBorderStyle: 'solid',
		...colors,
		...( same
			? { shapeBorderWidth: same }
			: sideValues( block, width, 'shapeBorderWidth', {
					property: ( side ) => `border-${ side }-width`,
					target: '.cf65-icon-slot',
				} ) ),
	};
}

// * Verlauf des Icons. Winkel 0 läuft in Stackable von links nach rechts.
function iconGradient( block ) {
	if ( block.attrs.iconColorType !== 'gradient' ) {
		return undefined;
	}
	const from = block.color( 'iconColor1' );
	const to = block.color( 'iconColor2' );
	if ( ! from || ! to ) {
		return undefined;
	}
	block.get( 'iconColorType' );
	const turn = Number( block.get( 'iconColorGradientDirection' ) ?? 0 ) || 0;
	return { from, to, angle: ( ( ( turn + 90 ) % 360 ) + 360 ) % 360 };
}

/**
 * Schalter mit Vorgabe „an“ (`get()` meldet `false` als leer).
 *
 * @param {Reader} block Block.
 * @param {string} key   Attribut.
 * @return {boolean} Ob er an ist.
 */
function isOn( block, key ) {
	block.get( key );
	return block.attrs[ key ] !== false;
}

/**
 * Übergang, Folien nebeneinander und Ablauf.
 *
 * @param {Reader} block Carousel.
 * @return {Object} Attribute.
 */
function carouselFlow( block ) {
	const fade = block.get( 'carouselType' ) === 'fade';
	const shown = block.each( 'slidesToShow', ( value ) =>
		Number( value ) >= 1 ? String( Number( value ) ) : undefined
	);
	const several =
		! fade && Object.values( shown ?? {} ).some( ( value ) => value > 1 );
	const gap = block.lengths( 'slideColumnGap' ) ?? { desktop: '30px' };
	const duration = block.get( 'fadeDuration' );
	const speed = Number( block.get( 'autoplaySpeed' ) ?? 4000 );
	block.get( 'infiniteScroll' );
	return {
		transition: fade ? 'fade' : undefined,
		transitionDuration:
			fade && duration !== undefined ? String( duration ) : undefined,
		slidesToShow: several ? shown : undefined,
		gap: several ? gap : undefined,
		// In Stackable an, solange nichts anderes gespeichert ist.
		...( isOn( block, 'autoplay' )
			? {
					autoplay: true,
					autoplaySpeed:
						speed > 0 && speed !== 4000
							? String( speed / 1000 )
							: undefined,
				}
			: // Die Pfeile laufen dort auch ohne „Infinite“ im Kreis.
				{ loop: true } ),
		dragScroll: true,
	};
}

/**
 * Pfeile mit den Vorgaben von Stackable: rund, weiss, auf dem Inhalt.
 *
 * @param {Reader}  block   Carousel.
 * @param {Context} context Umgebung.
 * @return {Object} Attribute.
 */
function carouselArrows( block, context ) {
	if ( ! isOn( block, 'showArrows' ) ) {
		return { showArrows: false };
	}
	const icon = block.find( '.stk-block-carousel__button__next svg' );
	const size = block.lengths( 'arrowWidth' ) ?? { desktop: '40px' };
	const height = block.attrs.arrowHeight;
	if ( isEmpty( height ) || height === block.attrs.arrowWidth ) {
		block.get( 'arrowHeight' );
	}
	const opacity = block.get( 'arrowOpacity' );
	const opacityHover = block.get( 'arrowOpacityHover' );
	return {
		arrowPosition:
			block.get( 'arrowPosition' ) === 'outside' ? 'outside' : 'sides',
		arrowAlign: block.choice( 'arrowAlign', FLEX_ALIGN ),
		arrowOffset: block.lengths( 'arrowButtonOffset' ) ?? {
			desktop: '12px',
		},
		arrowIcon:
			icon && icon.getAttribute( 'data-icon' ) !== 'chevron-right'
				? context.icons( icon.outerHTML )
				: undefined,
		arrowSize: size,
		arrowIconSize: block.lengths( 'arrowIconSize' ) ?? { desktop: '16px' },
		arrowRadius: length( block.get( 'arrowBorderRadius' ) ),
		arrowBorderWidth: { desktop: '0' },
		arrowColor: block.color( 'arrowIconColor' ) ?? '#000000',
		arrowColorHover: block.color( 'arrowIconColorHover' ),
		arrowBackground: block.color( 'arrowButtonColor' ) ?? '#ffffff',
		arrowBackgroundHover: block.color( 'arrowButtonColorHover' ),
		arrowOpacity: String( opacity ?? 0.9 ),
		arrowOpacityHover:
			opacityHover === undefined ? undefined : String( opacityHover ),
		hideArrowsMobile: isOn( block, 'showArrowsOnMobile' )
			? undefined
			: true,
	};
}

/**
 * Punkte mit den Vorgaben von Stackable: klein, grau, der aktive breit.
 *
 * @param {Reader} block Carousel.
 * @return {Object} Attribute.
 */
function carouselDots( block ) {
	if ( ! isOn( block, 'showDots' ) ) {
		return { showDots: false };
	}
	const size = length( block.get( 'dotsSize' ) ) ?? '8px';
	return {
		dotStyle: block.get( 'dotsStyle' ) === 'outline' ? undefined : 'solid',
		dotSize: size,
		dotGap: length( block.get( 'dotsGap' ) ) ?? '16px',
		dotRadius: length( block.get( 'dotsBorderRadius' ) ),
		dotActiveWidth: length( block.get( 'dotsActiveWidth' ) ) ?? '30px',
		dotActiveHeight: length( block.get( 'dotsActiveHeight' ) ),
		dotColor: block.color( 'dotsColor' ) ?? '#aaaaaa',
		dotColorHover: block.color( 'dotsColorHover' ) ?? '#1b1b1b',
		dotActiveColor: block.color( 'dotsActiveColor' ) ?? '#1b1b1b',
		controlsAlign: block.choice( 'dotsJustify', FLEX_ALIGN ),
		controlsOffset: block.lengths( 'dotsOffset' ) ?? { desktop: '12px' },
		hideDotsMobile: isOn( block, 'showDotsOnMobile' ) ? undefined : true,
	};
}

/**
 * @param {Reader}  block   Block.
 * @param {Context} context Umgebung.
 * @return {Object} Knoten.
 */
function convertIconButton( block, context ) {
	const LINK = '.cf65-icon-button__link';
	const link = block.find( 'a.stk-button, a.stk-link, button.stk-button' );
	const frame = buttonBox( block, LINK );
	const padding = block.sides( 'buttonPadding' );
	const same = padding && uniform( padding );
	// `padding` gilt für alle Geräte; sonst einzelne Seiten.
	const plain = ! padding
		? '12px'
		: same && Object.keys( same ).length === 1 && same.desktop;
	block.get( 'blockPadding' );
	[ 'url', 'newTab', 'linkUrl' ].forEach( ( key ) => block.get( key ) );
	return {
		name: 'cf65/icon-button',
		attributes: {
			...common( block, context ),
			icon: iconName( block, context ),
			label:
				link?.getAttribute( 'aria-label' ) ||
				block.get( 'ariaLabel' ) ||
				undefined,
			url: link?.getAttribute( 'href' ) || undefined,
			opensInNewTab:
				link?.getAttribute( 'target' ) === '_blank' ? true : undefined,
			textAlign: context.inGroup
				? undefined
				: ( block.choice( 'contentAlign', TEXT_ALIGN ) ??
					context.align ),
			size: block.lengths( 'iconSize' ) ?? { desktop: '1em' },
			...frame,
			// Ohne Angabe ist der Icon-Button in Stackable rund.
			borderRadius:
				isEmpty( block.attrs.buttonBorderRadius ) &&
				isEmpty( block.attrs.buttonBorderRadius2 )
					? '50%'
					: frame.borderRadius,
			...( plain
				? { padding: plain }
				: sideValues( block, padding, 'padding', { target: LINK } ) ),
			color: block.color( 'iconColor1' ) ?? '#ffffff',
			colorHover: block.color( 'iconColor1Hover' ),
			...iconEffects( block ),
		},
		inner: [],
	};
}

function convertIcon( block, context ) {
	// Die Form füllt den Block, sein Schatten liegt deshalb um sie.
	const shadows = ! isEmpty( block.attrs.shapeColor1 ) && {
		shapeShadow: sanitizeShadow( block.get( 'blockShadow' ) ) ?? undefined,
		shapeShadowHover:
			sanitizeShadow( block.get( 'blockShadowHover' ) ) ?? undefined,
	};
	return {
		name: 'cf65/icon',
		attributes: {
			...common( block, context ),
			icon: iconName( block, context ),
			...linkAttributes( block, block.find( 'a[href]' ), context ),
			textAlign:
				block.choice( 'contentAlign', TEXT_ALIGN ) ?? context.align,
			size: block.lengths( 'iconSize' ) ?? { desktop: '36px' },
			color: iconColor( block ),
			colorHover: block.color( 'iconColor1Hover' ),
			...iconShape( block ),
			...shadows,
			shapeColorHover: block.color( 'shapeColor1Hover' ),
			iconGradient: iconGradient( block ),
			...iconOutline( block ),
			...iconEffects( block ),
		},
		inner: [],
	};
}

// * Halber Abstand, z. B. `10px` → `5px`.
function half( value ) {
	const [ , number, unit ] = /^([0-9.]+)([a-z%]*)$/.exec( value ) ?? [];
	return number === undefined ? value : `${ Number( number ) / 2 }${ unit }`;
}

const pick = ( source, names ) =>
	Object.fromEntries( names.map( ( name ) => [ name, source[ name ] ] ) );

/**
 * Abstand aus älteren Stackable-Versionen: Dort war es die Breite, in der
 * das Icon steht.
 *
 * @param {Reader} block Icon mit Text.
 * @param {Reader} icon  Icon.
 * @return {Object|undefined} Abstand pro Gerät.
 */
function oldIconGap( block, icon ) {
	const area = block.lengths( 'iconGap' );
	if ( ! area ) {
		return undefined;
	}
	const sizes = icon.lengths( 'iconSize' ) ?? { desktop: '36px' };
	const padding = icon.attrs.shapeColor1
		? ( length( icon.attrs.shapePadding ) ?? '0' )
		: '0';
	const pixels = ( value ) =>
		/^-?[0-9.]+(?:px)?$/.test( value ) ? parseFloat( value ) : NaN;
	const result = {};
	let [ width, size ] = [ area.desktop, sizes.desktop ];
	for ( const device of DEVICES ) {
		width = area[ device ] ?? width;
		size = sizes[ device ] ?? size;
		const rest = pixels( width ) - pixels( size ) - 2 * pixels( padding );
		if ( Number.isNaN( rest ) ) {
			block.used.delete( 'iconGap' );
			return undefined;
		}
		if ( device === 'desktop' || area[ device ] || sizes[ device ] ) {
			result[ device ] = length( Math.max( rest, 0 ) );
		}
	}
	return result;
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
	const gap = block.lengths( 'iconGap2' ) ??
		oldIconGap( block, icon ) ?? { desktop: '16px' };
	const align = block.choice( 'contentAlign', TEXT_ALIGN ) ?? context.align;
	icon.get( 'contentAlign' );
	const { content, textAlign, ...style } = pick( text.attributes, [
		'content',
		...TEXT_STYLES,
	] );
	const look = themeHeading( label, context );
	if ( label.customCss ) {
		// Feste Zeilenhöhe oder Buchstabenabstand pro Gerät.
		context.notes.push( {
			block: label.name,
			type: 'attribute',
			value: 'lineHeight, letterSpacing',
		} );
	}
	const node = {
		name: 'cf65/icon-label',
		attributes: {
			...common( block, context ),
			styleHoverParent:
				block.hoverParent ||
				icon.hoverParent ||
				label.hoverParent ||
				undefined,
			icon: iconName( icon, context ),
			content,
			...( Object.keys( gap ).length > 1
				? { gapResponsive: gap }
				: { gap: gap.desktop } ),
			justify:
				align &&
				Object.fromEntries(
					Object.entries( align ).map( ( [ device, value ] ) => [
						device,
						JUSTIFY[ value ],
					] )
				),
			iconSize: icon.lengths( 'iconSize' ) ?? { desktop: '36px' },
			iconColor: iconColor( icon ),
			iconColorHover: icon.color( 'iconColor1Hover' ),
			...iconShape( icon ),
			shapeColorHover: icon.color( 'shapeColor1Hover' ),
			...iconOutline( icon ),
			...iconEffects( icon ),
			...linkAttributes( icon, icon.find( 'a[href]' ), context ),
			...look,
			...compact( style ),
			...( look.fontSize && {
				fontSize: { ...look.fontSize, ...style.fontSize },
			} ),
		},
		inner: [],
	};
	report( icon, context );
	report( label, context );
	return node;
}

// * Liste mit Icons oder Nummern; verschachtelte Listen bleiben unverändert.
/**
 * Einträge älterer Icon-Listen: Dort stehen sie als `<li>` im HTML der
 * Liste, einzelne Icons in `icons` (Nummer → SVG).
 *
 * @param {Reader} block Icon-Liste.
 * @return {Object[]} Einträge wie in neuen Listen.
 */
function oldListItems( block ) {
	const list = block.find( 'ul, ol' );
	if ( ! list || list.querySelector( 'ul, ol' ) ) {
		return [];
	}
	const icons = block.get( 'icons' ) ?? {};
	block.attrs.ordered ??= list.tagName === 'OL';
	block.attrs.iconSizeUnit ??= 'em';
	return [ ...list.children ].map( ( item, index ) => ( {
		blockName: `${ PREFIX }icon-list-item`,
		attrs: { icon: icons[ index + 1 ] },
		innerHTML: `<li><span class="stk-block-icon-list-item__text">${ item.innerHTML }</span></li>`,
	} ) );
}

function convertIconList( block, context ) {
	const items = (
		block.inner.length ? block.inner : oldListItems( block )
	).map( ( raw ) => new Reader( raw ) );
	if (
		! items.length ||
		items.some(
			( item ) =>
				item.name !== `${ PREFIX }icon-list-item` || item.inner.length
		)
	) {
		return null;
	}
	const ordered = block.get( 'ordered' ) === true;
	const stored = block.get( 'icon' );
	const iconGap = block.lengths( 'iconGap' ) ?? { desktop: '8px' };
	const columns = block.each( 'columns', ( value ) =>
		[ '1', '2', '3', '4', '5', '6' ].find(
			( count ) => count === String( value )
		)
	);
	const divider = block.get( 'listItemBorderStyle' );
	const hasDivider = [ 'solid', 'dashed', 'dotted', 'double' ].includes(
		divider
	);
	// Abstand über und unter der Linie zusammen ergibt den von Stackable.
	const gap = block.lengths( 'rowGap' ) ?? { desktop: '0' };
	if ( block.attrs.listFullWidth !== false ) {
		block.get( 'listFullWidth' );
		block.get( 'contentAlign' );
	}
	block.get( 'listDisplayStyle' );
	if ( block.attrs.hasPeriod !== false ) {
		block.get( 'hasPeriod' );
	}
	const { iconRotate, iconRotateHover, iconOpacity, iconOpacityHover } =
		iconEffects( block );
	const shared = common( block, context );
	// Ältere Stackable-Listen haben den Abstand auch nach dem letzten Eintrag.
	if (
		/\bli\s*\{[^}]*margin-bottom/.test( block.html ) &&
		gap.desktop !== '0'
	) {
		const own = shared.styleMarginBottom ?? {};
		let [ below, extra ] = [ '0', '0' ];
		shared.styleMarginBottom = {};
		for ( const device of DEVICES ) {
			below = own[ device ] ?? below;
			extra = gap[ device ] ?? extra;
			if ( own[ device ] || gap[ device ] ) {
				shared.styleMarginBottom[ device ] = add( below, extra );
			}
		}
	}
	return {
		name: 'cf65/icon-list',
		attributes: {
			...shared,
			...box( block, 'block', block.attrs.hasBackground ),
			...paddingPanels(
				block,
				block.sides(
					'blockPadding',
					block.attrs.hasBackground ? BACKGROUND_PADDING : undefined
				)
			),
			ordered: ordered || undefined,
			numberStyle: block.get( 'listType' ),
			icon:
				typeof stored === 'string' && stored.includes( '<svg' )
					? context.icons( stored )
					: undefined,
			iconSize: block.lengths( 'iconSize' ) ?? { desktop: '16px' },
			iconColor: block.color( 'markerColor' ),
			iconColorHover: block.color( 'markerColorHover' ),
			iconRotate,
			iconRotateHover,
			iconOpacity,
			iconOpacityHover,
			iconGapResponsive: iconGap,
			alignItems: block.each( 'iconVerticalAlignment', ( value ) =>
				[ ...Object.values( JUSTIFY ), 'baseline' ].find(
					( known ) => known === value
				)
			) ?? { desktop: 'center' },
			iconOffset: block.lengths( 'iconVerticalOffset' ),
			justify: block.choice( 'listAlignment', JUSTIFY ),
			gap: hasDivider
				? Object.fromEntries(
						Object.entries( gap ).map( ( [ device, value ] ) => [
							device,
							half( value ),
						] )
					)
				: gap,
			columns,
			columnGap:
				block.lengths( 'columnGap' ) ??
				( columns ? { desktop: '16px' } : undefined ),
			dividerStyle: block.clean(
				'listItemBorderStyle',
				hasDivider ? divider : undefined
			),
			dividerWidth: block.lengths( 'listItemBorderWidth' ),
			dividerColor:
				block.color( 'listItemBorderColor' ) ??
				( hasDivider ? 'rgba(0,0,0,0.4)' : undefined ),
			...typography( block ),
		},
		inner: items.map( ( item ) => {
			const icon = item.get( 'icon' );
			// Verweise auf die Liste, im Eintrag ohne Bedeutung.
			[ 'text', 'ordered', 'parentUniqueId' ].forEach( ( key ) =>
				item.get( key )
			);
			const attributes = {
				content:
					item
						.find( '.stk-block-icon-list-item__text' )
						?.innerHTML.trim() ?? '',
				icon:
					! ordered &&
					typeof icon === 'string' &&
					icon.includes( '<svg' )
						? context.icons( icon )
						: undefined,
				className: item.className,
			};
			return finish(
				item,
				'cf65/icon-list-item',
				attributes,
				[],
				context
			);
		} ),
	};
}

function convertSpacer( block, context ) {
	return {
		name: 'cf65/spacer',
		attributes: {
			...common( block, { ...context, flush: true } ),
			// Der Rand, den das Theme jedem Block gibt, gilt dort nicht.
			styleMarginBottom: context.flush ? undefined : { desktop: '0' },
			styleBackgroundColor: block.attrs.hasBackground
				? block.color( 'blockBackgroundColor' )
				: undefined,
			height: block.lengths( 'height' ) ?? { desktop: '50px' },
		},
		inner: [],
	};
}

function convertCountUp( block, context ) {
	const text = block.find( '.stk-block-count-up__text' );
	const { fontSize, textColor, ...style } = typography( block );
	const duration = Number( block.get( 'duration' ) );
	block.get( 'text' );
	return {
		name: 'cf65/count-up',
		attributes: {
			...common( block, { ...context, text: true } ),
			...box( block, 'block', block.attrs.hasBackground ),
			...paddingPanels(
				block,
				block.sides(
					'blockPadding',
					block.attrs.hasBackground ? BACKGROUND_PADDING : undefined
				)
			),
			number: text?.textContent.trim() ?? '',
			// Ohne Angabe zählt Stackable eine Sekunde lang.
			duration: duration > 0 ? duration / 1000 : 1,
			textAlign:
				block.choice( 'contentAlign', TEXT_ALIGN ) ?? context.align,
			numberSize: fontSize ?? { desktop: '48px' },
			numberColor: textColor,
			...style,
		},
		inner: [],
	};
}

// * Einstellungen des Bildes, die im Video Popup gleich heissen.
const VIDEO_IMAGE = [
	'width',
	'height',
	'borderRadius',
	'borderRadiusTopLeft',
	'borderRadiusTopRight',
	'borderRadiusBottomRight',
	'borderRadiusBottomLeft',
	'objectFit',
	'focalX',
	'focalY',
	'zoom',
	'zoomHover',
	'imageFilter',
	'imageFilterHover',
	'overlayColor',
	'overlayColorHover',
	'overlayColor2',
	'overlayAngle',
	'overlayOpacity',
	'overlayOpacityHover',
	'overlayBlend',
];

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
	const label = block.root
		?.querySelector( '[aria-label]' )
		?.getAttribute( 'aria-label' );
	block.get( 'ariaLabel' );
	// `get()` meldet `false` als leer.
	const off = ( key ) => {
		block.get( key );
		return block.attrs[ key ] === false ? false : undefined;
	};
	const active = block.attrs.hasBackground;
	const attributes = {
		...common( block, context ),
		...box( block, 'block', active ),
		...paddingPanels(
			block,
			block.sides(
				'blockPadding',
				active ? BACKGROUND_PADDING : undefined
			) ?? {}
		),
		videoUrl: url,
		// „Play Video“ ist die Vorgabe von Stackable, kein eigener Text.
		label: label && label !== 'Play Video' ? label : undefined,
		videoLoop: block.get( 'videoLoop' ) === true || undefined,
		videoDownload: off( 'videoDownload' ),
		videoFullscreen: off( 'videoFullscreen' ),
	};
	const image = part( 'image' );
	const found =
		image &&
		convertImage( image, { ...base( context ), flush: true } ).attributes;
	if ( found?.url ) {
		Object.assign( attributes, {
			...pick( found, VIDEO_IMAGE ),
			imageUrl: found.url,
			imageId: found.id,
			previewWidth: found.imageWidth,
			previewHeight: found.imageHeight,
			// Stackable zeigt das ganze Bild, nicht einen Ausschnitt in 16:9.
			previewRatio: { desktop: 'auto' },
			previewShadow: found.imageShadow,
			previewShadowHover: found.imageShadowHover,
			textAlign: found.imageWidth && found.textAlign,
		} );
	} else {
		// Ohne Bild zeigt Stackable nur den Knopf.
		attributes.buttonOnly = true;
		attributes.textAlign = { desktop: 'center' };
	}
	if ( image ) {
		report( image, context );
	}
	const icon = part( 'icon' );
	if ( icon ) {
		const { shapeColor, shapePadding, shapeRadius } = iconShape( icon );
		const size = icon.lengths( 'iconSize' ) ?? { desktop: '36px' };
		const space = shapePadding ?? '0';
		icon.get( 'contentAlign' );
		const total = Object.fromEntries(
			Object.entries( size ).map( ( [ device, value ] ) => {
				const sum = add( value, add( space, space ) );
				return [ device, sum.startsWith( 'calc' ) ? value : sum ];
			} )
		);
		Object.assign( attributes, {
			icon: iconName( icon, context ),
			iconSize: size,
			playSizeResponsive: total,
			playColor: icon.color( 'iconColor1' ),
			playColorHover: icon.color( 'iconColor1Hover' ),
			playBackground: shapeColor ?? 'transparent',
			playBackgroundHover: icon.color( 'shapeColor1Hover' ),
			// Ab 50 % ist die Form rund wie ohne Angabe.
			playRadius:
				shapeRadius?.endsWith( '%' ) && parseFloat( shapeRadius ) >= 50
					? undefined
					: shapeRadius,
			...Object.fromEntries(
				Object.entries( iconOutline( icon ) ).map(
					( [ key, value ] ) => [
						key.replace( 'shape', 'play' ),
						value,
					]
				)
			),
			...iconEffects( icon ),
		} );
		report( icon, context );
	}
	return { name: 'cf65/video-popup', attributes, inner: [] };
}

function convertCarousel( block, context ) {
	const slides = block.inner.map( ( raw ) => new Reader( raw ) );
	if ( slides.some( ( slide ) => slide.name !== `${ PREFIX }column` ) ) {
		return null;
	}
	const align = { center: 'center', 'flex-end': 'end' }[
		block.get( 'blockVerticalAlign' )
	];
	const attributes = {
		...common( block, context ),
		...box( block, 'block', block.attrs.hasBackground ),
		...paddingPanels( block, block.sides( 'blockPadding' ) ),
		...carouselFlow( block ),
		...carouselArrows( block, context ),
		...carouselDots( block ),
	};
	return {
		name: 'cf65/carousel',
		attributes,
		inner: slides.map( ( slide ) => {
			const node = convertColumn( slide, base( context ) );
			const { backgroundColor, backgroundColorHover, padding, ...rest } =
				node.attributes;
			// Breite und Lage gibt das Carousel vor.
			delete rest.width;
			delete rest.alignSelf;
			if ( rest.linkUrl ) {
				context.notes.push( {
					block: slide.name,
					type: 'attribute',
					value: 'blockLinkUrl',
				} );
			}
			return {
				name: 'cf65/carousel-slide',
				attributes: compact( {
					...rest,
					styleBackgroundColor: backgroundColor,
					styleBackgroundColorHover: backgroundColorHover,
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
	const margin = block.lengths( 'columnSpacing' ) ?? COLUMN_MARGIN;
	// Ohne `showScrollbar` blendet Stackable den Scrollbalken aus, die
	// gespeicherten Angaben dazu gelten dann nicht.
	const visible = block.get( 'showScrollbar' ) === true;
	const height = Number( block.get( 'scrollbarHeight' ) ?? 10 );
	const bar = {
		scrollbarColor: block.color( 'scrollbarThumbColor' ) ?? '#d3d3d3',
		scrollbarTrackColor: block.color( 'scrollbarTrackColor' ) ?? '#eeeeee',
		scrollbarSize: `${ height }px`,
		scrollbarRadius: length(
			block.get( 'scrollbarThumbRadius' ),
			block.unit( 'scrollbarThumbRadius', 'desktop', 'px' )
		),
	};
	const snap = block.get( 'horizontalScrollerSnap' ) ?? 'center';
	const trackHeight = length( block.get( 'horizontalScrollerHeight' ) );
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
			snap,
			snapType: snap === 'none' ? undefined : 'mandatory',
			dragScroll: true,
			trackHeight: trackHeight && { desktop: trackHeight },
			startOffset: block.lengths( 'horizontalScrollerLeftOffset' ),
			...( visible && height > 0 ? bar : { scrollbar: 'none' } ),
		},
		// Spalten sind nur in „Spalten“ erlaubt: jede bekommt ihre eigene.
		inner: block.inner.map( ( raw ) => {
			if ( raw.blockName !== `${ PREFIX }column` ) {
				return convertBlock( raw, { ...base( context ), last: true } );
			}
			const column = new Reader( raw );
			const spacing = column.sides( 'columnSpacing', margin );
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

/* ------------- Mehr anzeigen, Bild-Box, Zahlen-Box, Trenner, Beiträge */

/**
 * Fläche für Blöcke, die nur Rahmen, Schatten und eine Hintergrundfarbe
 * kennen. Bild und Verlauf werden gemeldet.
 *
 * @param {Reader}  block   Block.
 * @param {Context} context Umgebung.
 * @param {RegExp}  allowed Attribute, die der Block kennt.
 * @return {Object} Attribute.
 */
function plainSurface( block, context, allowed ) {
	const active = block.attrs.hasBackground;
	const all = box( block, 'block', active );
	const attributes = Object.fromEntries(
		Object.entries( all ).filter( ( [ key ] ) => allowed.test( key ) )
	);
	const ignored = Object.keys( all ).some(
		( key ) => ! allowed.test( key ) && key !== 'styleOverflow'
	);
	lost(
		block,
		context,
		{ ignored: ignored || undefined },
		[ 'ignored' ],
		'Background'
	);
	return {
		...attributes,
		...paddingPanels(
			block,
			block.sides(
				'blockPadding',
				active ? BACKGROUND_PADDING : undefined
			)
		),
	};
}

const START_END = { left: 'start', center: 'center', right: 'end' };

/**
 * Expand: kurzer und langer Text mit je einem Button. Der kurze Text wird
 * zum ersten Block, der nach dem Aufklappen verschwindet.
 *
 * @param {Reader}  block   Expand.
 * @param {Context} context Umgebung.
 * @return {Object|null} Knoten.
 */
function convertExpand( block, context ) {
	const part = ( role, name ) => {
		const raw = block.inner.find(
			( { blockName, attrs } ) =>
				blockName === PREFIX + name &&
				String( attrs?.className ).includes(
					`stk-block-expand__${ role }`
				)
		);
		if ( ! raw ) {
			return undefined;
		}
		// ARIA-Attribute für das Skript von Stackable.
		const { customAttributes, ...attrs } = raw.attrs;
		return { ...raw, attrs };
	};
	const [ short, more ] = [ 'short-text', 'more-text' ].map( ( role ) =>
		part( role, 'text' )
	);
	const [ show, hide ] = [ 'show-button', 'hide-button' ].map( ( role ) => {
		const raw = part( role, 'button' );
		return raw && new Reader( raw );
	} );
	if ( block.inner.length !== 4 || ! short || ! more || ! show || ! hide ) {
		return null;
	}
	block.get( 'customAttributes' );
	const align = block.choice( 'contentAlign', TEXT_ALIGN ) ?? context.align;
	const label = ( button ) =>
		button.find( '.stk-button__inner-text' )?.textContent.trim() ||
		undefined;

	[ 'url', 'text', 'newTab', 'linkUrl', 'icon' ].forEach( ( key ) =>
		show.get( key )
	);
	const type = partTypography( show, context, '', 'button' );
	const buttonAlign = show.choice( 'contentAlign', TEXT_ALIGN ) ?? align;
	if ( ! /\bis-style-link\b/.test( show.attrs.className ) ) {
		// Der Button von cf65 ist ein Textlink ohne Fläche.
		context.notes.push( {
			block: show.name,
			type: 'attribute',
			value: 'buttonBackgroundColor',
		} );
	}
	reportPart( show, context );

	return {
		name: 'cf65/expand',
		attributes: {
			...common( block, context ),
			...plainSurface(
				block,
				context,
				/^style(?:Border.*|Shadow.*|BackgroundColor(?:Hover)?)$/
			),
			teaser: true,
			moreLabel: label( show ),
			lessLabel: label( hide ),
			buttonAlign: START_END[ buttonAlign?.desktop ],
			buttonColor: type.color,
			buttonHoverColor: type.hover,
			...type.styles,
		},
		inner: [ short, more ].map( ( raw ) =>
			convertBlock( raw, { ...base( context ), align, flush: true } )
		),
	};
}

/**
 * Blöcke der Bild-Box, die erst bei Hover erscheinen: Deckkraft und
 * Verschiebung stehen in Stackable an jedem Block, bei uns an der Box.
 *
 * @param {Object[]} list    Blöcke über dem Bild.
 * @param {Context}  context Umgebung.
 * @return {{list: Object[], attributes: Object}} Blöcke ohne diese Angaben und Attribute der Box.
 */
function hoverReveal( list, context ) {
	const states = { revealTitle: [], revealContent: [] };
	let shift;
	const next = list.map( ( raw ) => {
		const { opacity, opacityParentHover, transform, ...attrs } =
			raw.attrs ?? {};
		const heading = raw.blockName === `${ PREFIX }heading`;
		const hidden =
			! isEmpty( opacity ) &&
			Number( opacity ) === 0 &&
			Number( opacityParentHover ) > 0;
		states[ heading ? 'revealTitle' : 'revealContent' ].push( hidden );
		if ( ! hidden ) {
			return raw;
		}
		shift ??= TRANSFORM_HOVER.exec( transform ?? '' )?.[ 2 ];
		delete attrs.transformParentHover;
		return { ...raw, attrs };
	} );
	const attributes = {};
	for ( const [ key, hidden ] of Object.entries( states ) ) {
		if ( hidden.includes( true ) ) {
			attributes[ key ] = '0';
		}
	}
	if ( new Set( states.revealContent ).size > 1 ) {
		// Ein Teil ist in Stackable immer sichtbar.
		context.notes.push( {
			block: `${ PREFIX }image-box`,
			type: 'attribute',
			value: 'opacityParentHover',
		} );
	}
	if ( shift ) {
		attributes.revealShift = shift;
	}
	return { list: next, attributes };
}

/**
 * Farbschicht der Bild-Box, normal und beim Überfahren der Box.
 *
 * @param {Reader} image   Bild.
 * @param {Object} picture Umgewandeltes Bild.
 * @return {Object} Attribute.
 */
function boxOverlay( image, picture ) {
	const hover =
		image.color( 'imageOverlayColorHover' ) ?? picture.overlayColorHover;
	const own = image.get( 'imageOverlayOpacityHover' );
	const opacityHover =
		own === undefined ? picture.overlayOpacityHover : String( own );
	if ( picture.overlayColor ) {
		return {
			...pick( picture, [
				'overlayColor',
				'overlayColor2',
				'overlayAngle',
				'overlayOpacity',
				'overlayBlend',
			] ),
			overlayColorHover: hover,
			overlayOpacityHover: opacityHover,
		};
	}
	const opacity = image.get( 'imageOverlayOpacity' );
	return {
		overlayColor: hover,
		overlayOpacity: '0',
		overlayOpacityHover:
			hover && ( opacityHover ?? String( opacity ?? 0.3 ) ),
		overlayBlend: picture.overlayBlend,
	};
}

/**
 * Image Box: In Stackable liegen Bild und Spalte übereinander. Bei uns ist
 * das Bild der Hintergrund der Box.
 *
 * @param {Reader}  block   Image Box.
 * @param {Context} context Umgebung.
 * @return {Object|null} Knoten.
 */
function convertImageBox( block, context ) {
	const [ imageRaw, columnRaw ] = block.inner;
	if (
		block.inner.length !== 2 ||
		imageRaw.blockName !== `${ PREFIX }image` ||
		columnRaw.blockName !== `${ PREFIX }column`
	) {
		return null;
	}
	// Vorgabe von Stackable, im Inhalt deshalb nicht gespeichert.
	block.attrs.contentAlign ??= 'center';
	const align = block.choice( 'contentAlign', TEXT_ALIGN );

	const image = new Reader( imageRaw );
	const { attributes: picture } = convertImage( image, {
		...base( context ),
		flush: true,
	} );
	const overlay = boxOverlay( image, picture );
	if ( picture.imageWidth?.desktop === '100%' ) {
		delete picture.imageWidth;
	}
	for ( const [ key, name ] of Object.entries( {
		imageAlt: 'alt',
		imageWidth: 'imageWidth',
		imageHasLightbox: 'lightbox',
	} ) ) {
		lost( image, context, picture, [ name ], key );
	}
	reportPart( image, context );

	const reveal = hoverReveal( columnRaw.innerBlocks ?? [], context );
	const column = new Reader( { ...columnRaw, innerBlocks: reveal.list } );
	column.get( 'templateLock' );
	column.get( 'columnSpacing' );
	const vertical = column.choice( 'containerVerticalAlign', VERTICAL_ALIGN );
	const { attributes: area, inner } = columnNode( column, {
		...base( context ),
		align,
	} );
	lost(
		column,
		context,
		area,
		[
			'backgroundColor',
			'styleBackgroundImage',
			'styleShadow',
			'styleBorderStyle',
			'linkUrl',
		],
		'Column'
	);
	reportPart( column, context );

	// Ein Rahmen um das Bild liegt in Stackable um die ganze Box, die um ihn
	// höher wird; der Text steht trotzdem gleich weit vom Rand.
	const edge = parseFloat( picture.styleBorderWidth );
	const framed = edge > 0 && isEmpty( block.attrs.blockBorderType );
	// Ohne Höhe zeigt Stackable das ganze Bild.
	const [ across, down ] = [ 'Width', 'Height' ].map( ( key ) =>
		Number( image.attrs[ `image${ key }Attribute` ] )
	);
	const whole = ! picture.imageHeight && across > 0 && down > 0;
	if ( whole ) {
		block.css( '&', 'aspect-ratio', `${ across } / ${ down }` );
	}
	const plus = ( values, size ) =>
		framed && values
			? Object.fromEntries(
					Object.entries( values ).map( ( [ device, value ] ) => {
						const sum = add( value, length( size ) );
						return [ device, /^-/.test( sum ) ? '0' : sum ];
					} )
				)
			: values;

	// Der Hintergrund der Box liegt in Stackable hinter dem Bild.
	const frame = Object.fromEntries(
		Object.entries( box( block, 'block', false ) ).filter( ( [ key ] ) =>
			/^style(?:Border|Shadow|Overflow)/.test( key )
		)
	);
	const rounded = Object.keys( frame ).some( ( key ) =>
		key.startsWith( 'styleBorderRadius' )
	);
	const link = block.find( '.stk-block-link' );
	const linked = linkAttributes( block, link, context );
	const justify = Object.values( area.justifyContent ?? {} ).every(
		( value ) => VERTICAL_ALIGN[ value ]
	)
		? area.justifyContent
		: undefined;
	return {
		name: 'cf65/image-box',
		attributes: {
			...common( block, context ),
			...( ! rounded &&
				Object.fromEntries(
					[
						'',
						'TopLeft',
						'TopRight',
						'BottomRight',
						'BottomLeft',
					].map( ( corner ) => [
						`styleBorderRadius${ corner }`,
						picture[ `borderRadius${ corner }` ],
					] )
				) ),
			styleShadow: picture.imageShadow,
			styleShadowHover: picture.imageShadowHover,
			...pick( picture, [
				'zoom',
				'zoomHover',
				'imageFilter',
				'imageFilterHover',
			] ),
			...( framed &&
				pick( picture, [
					'styleBorderStyle',
					'styleBorderColor',
					'styleBorderWidth',
				] ) ),
			...frame,
			styleBackgroundImage: picture.url && {
				url: picture.url,
				...( picture.id && { id: picture.id } ),
			},
			styleBackgroundFocusX: picture.focalX,
			styleBackgroundFocusY: picture.focalY,
			styleBackgroundRepeat: 'no-repeat',
			minHeight: plus(
				picture.imageHeight ?? { desktop: whole ? '0' : '350px' },
				2 * edge
			),
			verticalAlign: vertical ?? justify ?? { desktop: 'center' },
			textAlign: align,
			// Die Blöcke bringen ihre Abstände aus Stackable mit.
			gap: { desktop: '0' },
			stylePaddingBlock:
				plus( area.padding, -edge ) ??
				( area.paddingTop ? undefined : { desktop: '0' } ),
			stylePaddingInline:
				plus( area.padding, -edge ) ??
				( area.paddingTop ? undefined : { desktop: '0' } ),
			stylePaddingTop: plus( area.paddingTop, -edge ),
			stylePaddingRight: plus( area.paddingRight, -edge ),
			stylePaddingBottom: plus( area.paddingBottom, -edge ),
			stylePaddingLeft: plus( area.paddingLeft, -edge ),
			...overlay,
			...reveal.attributes,
			...linked,
			linkLabel: linked.linkUrl && linkLabel( link, inner ),
		},
		inner,
	};
}

/**
 * Number Box: in Stackable nur eine Zahl, ab Werk in einem Kreis.
 *
 * @param {Reader}  block   Number Box.
 * @param {Context} context Umgebung.
 * @return {Object} Knoten.
 */
function convertNumberBox( block, context ) {
	const align = block.choice( 'contentAlign', TEXT_ALIGN ) ?? context.align;
	const active = block.attrs.hasBackground;
	block.get( 'hasShape' );
	block.get( 'text' );
	const hasShape = block.attrs.hasShape !== false;
	const type = partTypography( block, context, '', 'number' );
	const shape = {};
	const size = block.lengths( 'shapeSize' );
	const look = box( block, 'shape', hasShape );
	if ( hasShape ) {
		for ( const [ key, value ] of Object.entries( look ) ) {
			const name = key
				.replace( /^styleBorderRadius/, 'shapeRadius' )
				.replace( /^styleBackgroundColor(?=$|Hover)/, 'shapeColor' )
				.replace( /^style(?=Border|Shadow)/, 'shape' );
			if ( name.startsWith( 'shape' ) ) {
				shape[ name ] =
					name === 'shapeBorderWidth' ? { desktop: value } : value;
			} else if ( name !== 'styleOverflow' ) {
				lost( block, context, look, [ key ], key );
			}
		}
		shape.shapeSize = size ?? { desktop: '96px' };
		shape.shapeColor ??= '#008de4';
		if (
			! Object.keys( shape ).some( ( k ) => /^shapeRadius/.test( k ) )
		) {
			shape.shapeRadius = '50%';
		}
		shape.shapeAlign = Object.fromEntries(
			Object.entries( align ?? { desktop: 'left' } ).map(
				( [ device, value ] ) => [ device, JUSTIFY[ value ] ]
			)
		);
	}
	return {
		name: 'cf65/number-box',
		attributes: {
			...common( block, context ),
			...box( block, 'block', active ),
			...paddingPanels(
				block,
				block.sides(
					'blockPadding',
					active ? BACKGROUND_PADDING : undefined
				)
			),
			number:
				block.find( '.stk-block-number-box__text' )?.innerHTML.trim() ??
				'',
			textAlign: align ?? { desktop: 'left' },
			...type.styles,
			numberSize: type.styles.numberSize ?? { desktop: '56px' },
			numberColor: type.color ?? ( hasShape ? '#ffffff' : undefined ),
			numberColorHover: type.hover,
			...shape,
		},
		inner: [],
	};
}

/**
 * Formen von Stackable → ähnlichste Form von cf65: Name, waagrecht
 * gespiegelt, ob der Unterschied kaum auffällt.
 */
const SEPARATORS = {
	'curve-1': [ 'curve', false, true ],
	'curve-1-inverted': [ 'valley', false, true ],
	'curve-2': [ 'curve', false ],
	'curve-2-inverted': [ 'valley', false ],
	'curve-3': [ 'valley', false, true ],
	'curve-3-inverted': [ 'curve', false, true ],
	'rounded-1': [ 'slant', false ],
	'rounded-1-inverted': [ 'slant', true ],
	'rounded-2': [ 'straight', false ],
	'rounded-2-inverted': [ 'straight', false ],
	'rounded-3': [ 'curve', false ],
	'rounded-3-inverted': [ 'valley', false ],
	'slant-1': [ 'slant', false, true ],
	'slant-1-inverted': [ 'slant', true, true ],
	'slant-2': [ 'notch', false, true ],
	'slant-2-inverted': [ 'triangle', false, true ],
	'straight-1': [ 'straight', false, true ],
	'straight-1-inverted': [ 'straight', false, true ],
	'wave-1': [ 'wave', true ],
	'wave-1-inverted': [ 'wave', false ],
	'wave-2': [ 'wave', true ],
	'wave-2-inverted': [ 'wave', false ],
	'wave-3': [ 'wave', true ],
	'wave-3-inverted': [ 'wave', false ],
	'wave-4': [ 'waves', true ],
	'wave-4-inverted': [ 'waves', false ],
};

/**
 * Trenner mit der ähnlichsten Form.
 *
 * @param {Reader}  block   Separator.
 * @param {Context} context Umgebung.
 * @return {Object} Knoten.
 */
function convertSeparator( block, context ) {
	const note = ( value ) =>
		context.notes.push( { block: block.name, type: 'attribute', value } );
	const stored = block.get( 'separatorDesign' ) ?? 'wave-1';
	const inverted = block.get( 'separatorInverted' ) === true;
	const name = stored + ( inverted ? '-inverted' : '' );
	const [ design, mirrored, close ] = Object.hasOwn( SEPARATORS, name )
		? SEPARATORS[ name ]
		: [ 'wave', false ];
	if ( ! close ) {
		note( 'separatorDesign' );
	}
	for ( const layer of [ 2, 3 ] ) {
		const keys = Object.keys( block.attrs ).filter( ( key ) =>
			key.toLowerCase().startsWith( `separatorlayer${ layer }` )
		);
		keys.forEach( ( key ) => block.get( key ) );
		if (
			keys.some(
				( key ) => key.endsWith( 'Show' ) && block.attrs[ key ] === true
			)
		) {
			note( `separatorLayer${ layer }` );
		}
	}
	block.get( 'separatorShow' );
	const width = Number( block.get( 'separatorWidth' ) );
	const front = block.get( 'separatorBringToFront' ) === true;
	const link = block.find( '.stk-block-link' )?.getAttribute( 'href' );
	if ( link ) {
		context.notes.push( { block: block.name, type: 'link', value: link } );
	}
	const attributes = {
		...common( block, context ),
		...Object.fromEntries(
			Object.entries(
				plainSurface(
					block,
					context,
					/^styleBackgroundColor(?:Hover)?$/
				)
			).filter( ( [ key ] ) => ! key.startsWith( 'stylePadding' ) )
		),
		align: [ 'wide', 'full' ].find(
			( value ) => value === ( block.attrs.align ?? 'full' )
		),
		design,
		flipX:
			( block.get( 'separatorFlipHorizontally' ) === true ) !== mirrored,
		flipY: block.get( 'separatorFlipVertically' ) === true,
		height: block.lengths( 'separatorHeight' ) ?? { desktop: '248px' },
		shapeWidth:
			width > 0 && width !== 1
				? { desktop: `${ Math.round( width * 100 ) }%` }
				: undefined,
		color: block.color( 'separatorColor' ) ?? '#ffffff',
	};
	if ( front ) {
		attributes.styleZIndex ??= { desktop: '6' };
	}
	return { name: 'cf65/separator', attributes, inner: [] };
}

/** Teile eines Beitrags ohne Angabe, in der Reihenfolge von Stackable. */
const POST_ORDER = [
	'category',
	'featured-image',
	'title',
	'meta',
	'excerpt',
	'readmore',
];

const POST_RATIOS = [ '16/9', '3/2', '4/3', '1/1', 'auto' ];
const POST_IMAGE_SIZES = [
	'thumbnail',
	'medium',
	'medium_large',
	'large',
	'full',
];

/**
 * @param {unknown} value IDs als Text („1, 2“) oder Liste.
 * @return {number[]|undefined} IDs.
 */
function idList( value ) {
	const ids = (
		Array.isArray( value ) ? value : String( value ?? '' ).split( ',' )
	)
		.map( Number )
		.filter( ( id ) => Number.isInteger( id ) && id > 0 );
	return ids.length ? ids : undefined;
}

/**
 * Abfrage der Beiträge.
 *
 * @param {Reader}              block Posts.
 * @param {(v: string) => void} note  Meldet eine Einstellung.
 * @return {Object} Attribute.
 */
function postsQuery( block, note ) {
	const orderBy = block.get( 'orderBy' ) ?? 'date';
	const known = [
		'date',
		'modified',
		'title',
		'menu_order',
		'rand',
		'comment_count',
	].includes( orderBy );
	if ( ! known ) {
		note( 'orderBy' );
	}
	const taxonomy = block.get( 'taxonomyType' ) ?? 'category';
	const terms = idList( block.get( 'taxonomy' ) );
	const excluded = block.get( 'taxonomyFilterType' ) === '__not_in';
	if ( terms && excluded ) {
		note( 'taxonomyFilterType' );
	}
	const count = Number( block.get( 'numberOfItems' ) ?? 6 );
	const offset = Number( block.get( 'postOffset' ) ?? 0 );
	if ( count > 50 ) {
		note( 'numberOfItems' );
	}
	block.get( 'stkQueryId' );
	return {
		postType: block.get( 'type' ) ?? 'post',
		perPage: Math.min( 50, Math.max( 1, Math.round( count ) || 6 ) ),
		offset: offset > 0 ? Math.round( offset ) : undefined,
		orderBy: known ? orderBy : 'date',
		order: block.get( 'order' ) === 'asc' ? 'asc' : 'desc',
		taxQuery: terms && ! excluded ? { [ taxonomy ]: terms } : undefined,
		include: idList( block.get( 'postInclude' ) ),
		exclude: idList( block.get( 'postExclude' ) ),
		// Bei cf65 ab Werk an, bei Stackable aus.
		excludeCurrent: block.get( 'excludeCurrentPost' ) === true,
	};
}

/**
 * Teile eines Beitrags und ihre Reihenfolge.
 *
 * @param {Reader}  block Posts.
 * @param {boolean} list  Ob das Bild neben dem Text steht.
 * @return {string[]} Elemente.
 */
function postsElements( block, list ) {
	const order = block.get( 'contentOrder' );
	const parts = Array.isArray( order ) ? order : POST_ORDER;
	const shown = ( key, element ) =>
		isOn( block, `${ key }Show` ) ? [ element ] : [];
	const meta = [
		...shown( 'author', 'author' ),
		...shown( 'date', 'date' ),
		...shown( 'comments', 'comments' ),
	];
	const elements = {
		'featured-image': shown( 'image', 'image' ),
		title: shown( 'title', 'title' ),
		category: shown( 'category', 'terms' ),
		meta: isOn( block, 'metaShow' ) ? meta : [],
		excerpt: shown( 'excerpt', 'excerpt' ),
		readmore: shown( 'readmore', 'button' ),
	};
	return [
		...new Set( [
			...( list ? elements[ 'featured-image' ] : [] ),
			...parts.flatMap( ( part ) => elements[ part ] ?? [] ),
		] ),
	];
}

/**
 * Posts: Beiträge als Karten oder Liste. Die Bauweisen der Pro-Version
 * werden auf diese beiden zurückgeführt.
 *
 * @param {Reader}  block   Posts.
 * @param {Context} context Umgebung.
 * @return {Object} Knoten.
 */
function convertPosts( block, context ) {
	const note = ( value ) =>
		context.notes.push( { block: block.name, type: 'attribute', value } );
	const design =
		/(?:^|\s)is-style-([a-z0-9-]+)/.exec(
			block.attrs.className ?? ''
		)?.[ 1 ] ?? 'default';
	const list = /^(?:list|horizontal)/.test( design );
	if ( ! [ 'default', 'list' ].includes( design ) ) {
		note( `is-style-${ design }` );
	}

	const container = Boolean( block.attrs.hasContainer );
	const look = box( block, 'container', container );
	const padding = uniform(
		block.sides(
			'containerPadding',
			container ? CONTAINER_PADDING : undefined
		)
	);
	if ( container && padding === null ) {
		note( 'containerPadding' );
	}
	lost(
		block,
		context,
		look,
		[
			'styleBackgroundImage',
			'styleBackgroundColor2',
			'styleBorderWidthTop',
			'styleBorderRadiusTopLeft',
		],
		'Container'
	);

	const type = Object.fromEntries(
		[
			[ 'title', 'title' ],
			[ 'meta', 'meta' ],
			[ 'excerpt', 'excerpt' ],
			[ 'readmore', 'button' ],
		].map( ( [ from, to ] ) => [
			to,
			partTypography( block, context, from, to ),
		] )
	);
	const level = /^h([2-6])$/.exec( block.get( 'titleTextTag' ) ?? 'h3' );
	if ( ! level ) {
		note( 'titleTextTag' );
	}

	// Ein gemeinsamer Abstand statt einem pro Teil.
	const spacings = [
		'image',
		'title',
		'category',
		'meta',
		'excerpt',
		'readmore',
	]
		.map( ( key ) => block.lengths( `${ key }Spacing` ) )
		.filter( Boolean );
	if ( new Set( spacings.map( ( v ) => JSON.stringify( v ) ) ).size > 1 ) {
		note( 'titleSpacing' );
	}

	const width = block.lengths( 'imageWidth', 'px' );
	if ( list && width && width.desktop !== '35%' ) {
		note( 'imageWidth' );
	}
	const size = block.get( 'imageSize' ) ?? 'full';
	if ( ! POST_IMAGE_SIZES.includes( size ) ) {
		note( 'imageSize' );
	}
	const ratio = String( block.get( 'imageAspectRatio' ) ?? 'auto' ).replace(
		/\s/g,
		''
	);
	if ( ! POST_RATIOS.includes( ratio ) ) {
		note( 'imageAspectRatio' );
	}
	if ( ! isOn( block, 'imageHasLink' ) ) {
		note( 'imageHasLink' );
	}
	const corners = radius( block, 'image' );
	lost( block, context, corners, [ 'corners' ], 'imageBorderRadius' );
	const zoom = block.get( 'imageZoomHover' );
	if ( block.attrs.taxonomyTypeToDisplay === 'category' ) {
		block.get( 'taxonomyTypeToDisplay' );
	}
	if ( block.attrs.metaSeparator === 'dot' ) {
		block.get( 'metaSeparator' );
	}
	if (
		block.inner.some( ( raw ) => raw.blockName.endsWith( 'load-more' ) )
	) {
		note( 'load-more' );
	}

	const align = block.choice( 'contentAlign', TEXT_ALIGN ) ?? context.align;
	const columns = block.each( 'columns', ( value ) =>
		[ '1', '2', '3', '4', '5', '6' ].find(
			( count ) => count === String( value )
		)
	);
	const words = Number( block.get( 'excerptLength' ) ?? 55 );
	return {
		name: 'cf65/posts',
		attributes: {
			...common( block, context ),
			...plainSurface(
				block,
				context,
				/^styleBackgroundColor(?:Hover)?$/
			),
			align: [ 'wide', 'full' ].find(
				( value ) => value === block.attrs.align
			),
			...postsQuery( block, note ),
			layout: list ? 'list' : 'card',
			elements: postsElements( block, list ),
			titleLevel: level ? Number( level[ 1 ] ) : 3,
			excerptLength: Math.min( 100, Math.max( 5, words || 55 ) ),
			imageSize: POST_IMAGE_SIZES.includes( size ) ? size : 'large',
			buttonText: block.get( 'readmoreText' ),
			pagination: block.inner.length ? 'numbers' : undefined,
			columns: { ...columns, desktop: columns?.desktop ?? '2' },
			gap: block.lengths( 'columnGap' ) ?? { desktop: '24px' },
			rowGap:
				block.lengths( 'rowGap' ) ??
				( container ? undefined : { desktop: '32px' } ),
			contentGap: spacings[ 0 ] ?? BLOCK_MARGIN,
			textAlign:
				align &&
				Object.fromEntries(
					Object.entries( align ).map( ( [ device, value ] ) => [
						device,
						START_END[ value ],
					] )
				),
			imageRatio: POST_RATIOS.includes( ratio ) ? ratio : 'auto',
			imageHeight: block.lengths( 'imageHeight' ),
			imageRadius: corners.value,
			imageZoomHover: Number( zoom ) >= 1 ? String( zoom ) : undefined,
			...( container && {
				itemPadding: padding ?? undefined,
				itemBackground: look.styleBackgroundColor ?? '#ffffff',
				itemBackgroundHover: look.styleBackgroundColorHover,
				itemRadius: look.styleBorderRadius,
				itemBorderWidth: look.styleBorderWidth,
				itemBorderColor: look.styleBorderColor,
				itemShadow:
					look.styleShadow ??
					( block.attrs.containerShadow === 'none'
						? undefined
						: '0px 4px 24px #0000000a' ),
				itemShadowHover: look.styleShadowHover,
			} ),
			...type.title.styles,
			...type.meta.styles,
			...type.excerpt.styles,
			...type.button.styles,
			titleColor: type.title.color,
			titleColorHover: type.title.hover,
			metaColor: type.meta.color,
			textColor: type.excerpt.color,
			buttonColor: type.button.color,
			buttonColorHover: type.button.hover,
		},
		inner: [],
	};
}

const CONVERTERS = {
	columns: convertColumns,
	feature: convertColumns,
	'feature-grid': convertColumns,
	card: convertCard,
	hero: convertHero,
	'call-to-action': convertBox( 'cf65/call-to-action', { align: true } ),
	'icon-box': convertIconBox,
	'pricing-box': convertBox( 'cf65/pricing-box', { border: true } ),
	// Unsere Blöcke geben Foto und Raster vor, die Karte nicht.
	'team-member': convertBox( 'cf65/card' ),
	testimonial: convertBox( 'cf65/card' ),
	price: convertPrice,
	accordion: convertAccordion,
	tabs: convertTabs,
	timeline: convertTimeline,
	notification: convertNotification,
	divider: convertDivider,
	blockquote: convertBlockquote,
	'table-of-contents': convertContents,
	countdown: convertCountdown,
	map: convertMap,
	'progress-bar': convertProgress,
	'progress-circle': convertProgress,
	heading: convertText,
	text: convertText,
	subtitle: convertSubtitle,
	button: convertButton,
	'button-group': convertButtonGroup,
	image: convertImage,
	icon: convertIcon,
	'icon-button': convertIconButton,
	'icon-label': convertIconLabel,
	'icon-list': convertIconList,
	spacer: convertSpacer,
	'count-up': convertCountUp,
	'video-popup': convertVideoPopup,
	carousel: convertCarousel,
	'horizontal-scroller': convertScroller,
	expand: convertExpand,
	'image-box': convertImageBox,
	'number-box': convertNumberBox,
	separator: convertSeparator,
	posts: convertPosts,
};

/**
 * Linie über oder unter einer Überschrift als eigene Trennlinie. Der
 * Aussenabstand auf dieser Seite geht von der Überschrift auf die Linie über.
 *
 * @param {Reader}         block      Überschrift.
 * @param {Object}         attributes Attribute der Überschrift.
 * @param {'top'|'bottom'} side       Seite.
 * @return {Object[]} Knoten, leer ohne Linie.
 */
function headingLine( block, attributes, side ) {
	const name = ( key ) => `${ side }Line${ key }`;
	if ( block.get( `show${ capital( name( '' ) ) }` ) !== true ) {
		return [];
	}
	const [ outer, inner ] = [ 'top', 'bottom' ]
		.sort( ( a ) => ( a === side ? -1 : 1 ) )
		.map( ( key ) => `styleMargin${ capital( key ) }` );
	const gap = block.lengths( name( 'Margin' ) ) ?? { desktop: '0' };
	const line = {
		name: 'cf65/divider',
		attributes: compact( {
			thickness: block.lengths( name( 'Height' ) )?.desktop ?? '4px',
			color: block.color( name( 'Color' ) ) ?? '#000000',
			width: block.lengths( name( 'Width' ) ) ?? { desktop: '100px' },
			align: block.choice( name( 'Align' ), DIVIDER_ALIGN ) ?? {
				desktop: '0 auto',
			},
			[ outer ]: attributes[ outer ] ?? { desktop: '0' },
			[ inner ]: gap,
		} ),
		inner: [],
	};
	attributes[ outer ] = { desktop: '0' };
	return [ line ];
}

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
							single: true,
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
	// Zwischen fremden Blöcken ist kein Platz für weitere.
	const lines =
		node.name === 'cf65/heading' && ! context.single
			? [ 'top', 'bottom' ].map( ( side ) =>
					headingLine( block, node.attributes, side )
				)
			: [ [], [] ];
	const result = finish(
		block,
		node.name,
		node.attributes,
		node.inner,
		context
	);
	return lines.flat().length
		? { list: [ ...lines[ 0 ], result, ...lines[ 1 ] ] }
		: result;
}

/**
 * Wandelt alle Stackable-Blöcke einer Liste um.
 *
 * @param {Object[]}                blocks  Geparste Blöcke.
 * @param {(svg: string) => string} icons   Liefert den Icon-Namen zu einem SVG.
 * @param {string}                  [theme] Kürzel des Themes der Website.
 * @return {{nodes: Object[], notes: Object[]}} Knoten und Hinweise.
 */
export function convertStackable( blocks, icons, theme ) {
	const notes = [];
	return {
		nodes: mergeSiblings(
			blocks.map( ( raw ) =>
				convertBlock( raw, {
					notes,
					icons,
					blocksy: theme === 'blocksy',
					flow: true,
				} )
			)
		),
		notes,
	};
}
