/**
 * Liest einen geparsten Stackable-Block: Attribute (mit Buchführung, welche
 * verwendet wurden) und Inhalte aus dem gespeicherten HTML.
 */
import {
	add,
	color,
	deviceKey,
	DEVICES,
	isEmpty,
	isPlain,
	length,
	responsive,
	SIDES,
} from './values';

/** Ohne Wirkung auf die Darstellung oder über einen anderen Weg gelesen. */
const IGNORED =
	/^(?:uniqueId|version|hasP|lock|className|anchor|align|hasBackground|hasContainer|columnAdjacentCount.*|imageWidthAttribute|imageHeightAttribute|(?:block|container)BackgroundMedia(?:Thumbnail)?Id(?:Tablet|Mobile)?|useThemeTextMargins|.+Unit(?:Tablet|Mobile)?|backgroundColorScheme|textRemoveTextMargins)$/;

/** Klassen, die Stackable und der Editor selbst vergeben. */
const OWN_CLASS =
	/^(?:stk-.*|wp-block-.*|is-style-.*|has-.*|align(?:wide|full|left|right|center))$/;

/** Übergeordneter Hover: Stackable zeigt den Wert, sobald die Maus auf der Box ist. */
const PARENT_HOVER = /^(?!.*(?:Tablet|Mobile)).+(?=ParentHover$)/;

/**
 * Macht aus „Hover der übergeordneten Box“ einen gewöhnlichen Hover-Wert.
 *
 * @param {Object} source Attribute.
 * @return {{attrs: Object, active: boolean, lost: string[]}} Attribute, ob einer
 * wirkt, und eigene Hover-Werte, die dadurch wegfallen.
 */
function parentHover( source ) {
	const attrs = { ...source };
	const lost = [];
	let active = false;
	const same = ( a, b ) => JSON.stringify( a ) === JSON.stringify( b );
	for ( const key of Object.keys( source ) ) {
		const [ name ] = PARENT_HOVER.exec( key ) ?? [];
		if ( ! name ) {
			continue;
		}
		const value = source[ key ];
		const own = source[ `${ name }Hover` ];
		delete attrs[ key ];
		if ( isEmpty( value ) || same( value, source[ name ] ) ) {
			continue;
		}
		active = true;
		attrs[ `${ name }Hover` ] = value;
		if (
			! isEmpty( own ) &&
			! same( own, value ) &&
			! same( own, source[ name ] )
		) {
			lost.push( `${ name }Hover` );
		}
	}
	return { attrs, active, lost };
}

/** Angaben zum Hintergrund, die nur mit Bild oder Video wirken. */
const MEDIA_ONLY =
	/^(block|container)Background(?:Position|Repeat|Size|Custom(?:Size|X|Y)|Attachment|FixedAttachment|BlendMode|ImageBlendMode|TintStrength)/;

/** Werte, die dem Standard entsprechen und nichts bewirken. */
const NEUTRAL = [ 'none', 'default' ];

export default class Reader {
	/**
	 * @param {Object} raw Block aus `block-serialization-default-parser`.
	 */
	constructor( raw ) {
		this.name = raw.blockName;
		const { attrs, active, lost } = parentHover( raw.attrs ?? {} );
		this.attrs = attrs;
		this.hoverParent = active;
		this.lostHover = lost;
		this.inner = ( raw.innerBlocks ?? [] ).filter(
			( block ) => block.blockName
		);
		this.html = raw.innerHTML ?? '';
		this.used = new Set();
		this.rules = { desktop: {}, tablet: {}, mobile: {} };
	}

	/** @return {Element|null} Äusseres Element des gespeicherten HTML. */
	get root() {
		if ( this.element === undefined ) {
			const { DOMParser } = globalThis;
			this.element = new DOMParser().parseFromString(
				this.html,
				'text/html'
			).body.firstElementChild;
		}
		return this.element;
	}

	/**
	 * @param {string} selector CSS-Selektor.
	 * @return {Element|null} Element im gespeicherten HTML.
	 */
	find( selector ) {
		return this.root?.querySelector( selector ) ?? null;
	}

	/**
	 * @param {string} key Attribut.
	 * @return {unknown} Wert oder undefined, wenn leer.
	 */
	get( key ) {
		this.used.add( key );
		return isEmpty( this.attrs[ key ] ) ? undefined : this.attrs[ key ];
	}

	/**
	 * @param {string} key Attribut.
	 * @return {string|undefined} Farbe.
	 */
	color( key ) {
		return this.clean( key, color( this.get( key ) ) );
	}

	/**
	 * Merkt sich Attribute, deren Wert nicht lesbar war.
	 *
	 * @template T
	 * @param {string} key   Attribut.
	 * @param {T}      value Umgerechneter Wert.
	 * @return {T} Wert.
	 */
	clean( key, value ) {
		if ( value === undefined && ! isEmpty( this.attrs[ key ] ) ) {
			this.used.delete( key );
		}
		return value;
	}

	/**
	 * Werte pro Gerät.
	 *
	 * @param {string}                                     key     Attribut.
	 * @param {(value: unknown, unit?: string) => unknown} convert Umrechnung `( value, unit ) => Wert`.
	 * @param {string}                                     [unit]  Standard-Einheit.
	 * @return {Object|undefined} Werte pro Gerät.
	 */
	each( key, convert, unit = 'px' ) {
		return responsive(
			Object.fromEntries(
				DEVICES.map( ( device ) => {
					const name = deviceKey( key, device );
					return [
						device,
						this.clean(
							name,
							convert(
								this.get( name ),
								this.unit( key, device, unit )
							)
						),
					];
				} )
			)
		);
	}

	/**
	 * @param {string} key      Attribut.
	 * @param {string} device   Gerät.
	 * @param {string} fallback Standard-Einheit.
	 * @return {string} Einheit.
	 */
	unit( key, device, fallback ) {
		return (
			this.attrs[ deviceKey( `${ key }Unit`, device ) ] ||
			this.attrs[ `${ key }Unit` ] ||
			fallback
		);
	}

	/**
	 * @param {string} key    Attribut.
	 * @param {string} [unit] Standard-Einheit.
	 * @return {Object|undefined} Längen pro Gerät.
	 */
	lengths( key, unit ) {
		return this.each( key, length, unit );
	}

	/**
	 * @param {string}                 key Attribut.
	 * @param {Object<string, string>} map Stackable-Wert → cf65-Wert.
	 * @return {Object|undefined} Werte pro Gerät.
	 */
	choice( key, map ) {
		return this.each( key, ( value ) =>
			typeof value === 'string' && Object.hasOwn( map, value )
				? map[ value ]
				: undefined
		);
	}

	/**
	 * Vier Seiten pro Gerät. Leere Seiten erben vom grösseren Gerät oder
	 * haben den Standardwert.
	 *
	 * @param {string} key        Attribut.
	 * @param {Object} [defaults] Standardwert `{ desktop, mobile }`.
	 * @return {Object|undefined} `{ desktop: { top, … }, … }`.
	 */
	sides( key, defaults ) {
		const own = {};
		const result = {};
		for ( const device of DEVICES ) {
			const value = this.get( deviceKey( key, device ) );
			const unit = this.unit( key, device, 'px' );
			for ( const side of SIDES ) {
				own[ side ] = length( value?.[ side ], unit ) ?? own[ side ];
			}
			const initial = defaults?.[ device ];
			if ( ! value && initial === undefined ) {
				continue;
			}
			const standard =
				initial ??
				( device === 'mobile' ? undefined : defaults?.desktop );
			result[ device ] = Object.fromEntries(
				SIDES.map( ( side ) => [ side, own[ side ] ?? standard ] )
			);
		}
		if ( SIDES.every( ( side ) => own[ side ] !== undefined ) ) {
			// Alles gesetzt: Geräte ohne eigene Werte erben.
			for ( const device of [ 'tablet', 'mobile' ] ) {
				if ( isEmpty( this.attrs[ deviceKey( key, device ) ] ) ) {
					delete result[ device ];
				}
			}
		}
		return Object.keys( result ).length ? result : undefined;
	}

	/**
	 * Ergänzt eigenes CSS für Werte ohne passende cf65-Einstellung.
	 *
	 * @param {string}           selector `&` = Block selbst.
	 * @param {string}           property CSS-Eigenschaft.
	 * @param {string|undefined} value    Wert.
	 * @param {string}           [device] Gerät.
	 */
	css( selector, property, value, device = 'desktop' ) {
		if ( value === undefined ) {
			return;
		}
		const rules = this.rules[ device ];
		rules[ selector ] = { ...rules[ selector ], [ property ]: value };
	}

	/**
	 * Wie `css()`, mit einem Wert pro Gerät.
	 *
	 * @param {string}           selector `&` = Block selbst.
	 * @param {string}           property CSS-Eigenschaft.
	 * @param {Object|undefined} values   Werte pro Gerät.
	 */
	cssEach( selector, property, values ) {
		for ( const device of DEVICES ) {
			this.css( selector, property, values?.[ device ], device );
		}
	}

	/** @return {string|undefined} Text für das Attribut `customCss`. */
	get customCss() {
		const block = ( rules, indent ) =>
			Object.entries( rules )
				.map(
					( [ selector, declarations ] ) =>
						`${ indent }${ selector } {\n${ Object.entries(
							declarations
						)
							.map(
								( [ property, value ] ) =>
									`${ indent }\t${ property }: ${ value };`
							)
							.join( '\n' ) }\n${ indent }}`
				)
				.join( '\n' );
		const media = ( device, width ) =>
			Object.keys( this.rules[ device ] ).length
				? `@media (max-width: ${ width }px) {\n${ block(
						this.rules[ device ],
						'\t'
					) }\n}`
				: '';
		const text = [
			block( this.rules.desktop, '' ),
			media( 'tablet', 1024 ),
			media( 'mobile', 767 ),
		]
			.filter( Boolean )
			.join( '\n' );
		return text || undefined;
	}

	/** @return {string|undefined} Zusätzliche CSS-Klassen des Benutzers. */
	get className() {
		const own = String( this.attrs.className ?? '' )
			.split( /\s+/ )
			.filter( ( name ) => name && ! OWN_CLASS.test( name ) );
		return own.length ? own.join( ' ' ) : undefined;
	}

	/** @return {string|undefined} HTML-Anker. */
	get anchor() {
		return this.attrs.anchor || this.root?.id || undefined;
	}

	/**
	 * @param {string} key Attribut.
	 * @return {boolean} Ob es in Stackable ohne ein anderes nichts bewirkt.
	 */
	isInactive( key ) {
		const { attrs } = this;
		// Schatten ohne Ausdehnung.
		if ( /^0(?:px)?(?: 0(?:px)?){2,3}(?: |$)/.test( attrs[ key ] ) ) {
			return true;
		}
		if (
			key === 'columnSpacing' &&
			/\/(?:columns|feature-grid)$/.test( this.name )
		) {
			return true;
		}
		if ( /^blockBackground/.test( key ) && ! attrs.hasBackground ) {
			return true;
		}
		if (
			/^container(?:Background|Border|Shadow)/.test( key ) &&
			/\/columns?$/.test( this.name ) &&
			! attrs.hasContainer
		) {
			return true;
		}
		const [ , prefix ] = MEDIA_ONLY.exec( key ) ?? [];
		if ( prefix ) {
			return ! DEVICES.some(
				( device ) =>
					! isEmpty(
						attrs[
							deviceKey( `${ prefix }BackgroundMediaUrl`, device )
						]
					) ||
					! isEmpty(
						attrs[
							deviceKey(
								`${ prefix }BackgroundMediaExternalUrl`,
								device
							)
						]
					)
			);
		}
		// Lage des Blocks: wirkt nur mit begrenzter Breite.
		const [ , size ] =
			/^(block|container)HorizontalAlign/.exec( key ) ?? [];
		return Boolean(
			size &&
			DEVICES.every( ( device ) =>
				isEmpty( attrs[ deviceKey( `${ size }Width`, device ) ] )
			)
		);
	}

	/** @return {string[]} Gesetzte Attribute, die niemand gelesen hat. */
	get unused() {
		return [
			...Object.keys( this.attrs ).filter(
				( key ) =>
					! this.used.has( key ) &&
					! IGNORED.test( key ) &&
					! isEmpty( this.attrs[ key ] ) &&
					! NEUTRAL.includes( this.attrs[ key ] ) &&
					! this.isInactive( key )
			),
			...this.lostHover,
		];
	}
}

/**
 * Zwei Vier-Seiten-Werte addieren.
 *
 * @param {Object|undefined} a Seiten pro Gerät.
 * @param {Object|undefined} b Seiten pro Gerät.
 * @return {Object|undefined} Summe pro Gerät.
 */
export function addSides( a, b ) {
	if ( ! a || ! b ) {
		return a ?? b;
	}
	const result = {};
	let [ x, y ] = [ {}, {} ];
	for ( const device of DEVICES ) {
		if ( ! a[ device ] && ! b[ device ] ) {
			continue;
		}
		x = a[ device ] ?? x;
		y = b[ device ] ?? y;
		const [ left, right ] = [ x, y ];
		result[ device ] = Object.fromEntries(
			SIDES.map( ( side ) => [
				side,
				add( left[ side ], right[ side ] ),
			] )
		);
	}
	return result;
}

/**
 * Fasst gleiche Seiten zusammen.
 *
 * @param {Object|undefined} values Seiten pro Gerät.
 * @param {string[]}         names  Seiten, die gleich sein müssen.
 * @return {Object|null|undefined} Wert pro Gerät; null, wenn die Seiten
 * verschieden sind oder der Wert eigenes CSS braucht.
 */
export function uniform( values, names = SIDES ) {
	if ( ! values ) {
		return undefined;
	}
	const result = {};
	for ( const device of DEVICES ) {
		const sides = values[ device ];
		if ( ! sides ) {
			continue;
		}
		const value = sides[ names[ 0 ] ];
		if (
			names.some( ( side ) => sides[ side ] !== value ) ||
			! isPlain( value )
		) {
			return null;
		}
		result[ device ] = value;
	}
	return responsive( result );
}
