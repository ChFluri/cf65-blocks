<?php
/**
 * Wandelt eine hochgeladene SVG-Datei in ein Icon im Format von icons.json um.
 *
 * Die Datei selbst wird nie gespeichert oder ausgegeben: Übernommen werden
 * nur Geometrie und wenige geprüfte Darstellungswerte, das SVG baut
 * {@see IconLibrary} daraus neu. Skripte, Event-Handler und Verweise können
 * so nicht in die Ausgabe gelangen. Farben entfallen (einfarbig).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

// phpcs:disable WordPress.NamingConventions.ValidVariableName.UsedPropertyNotSnakeCase -- Eigenschaften der DOM-Erweiterung.

namespace Cf65\Blocks\Icons;

/**
 * SVG → Icon.
 */
final class SvgImporter {

	public const MAX_BYTES = 100000;

	private const MAX_SHAPES = 200;

	private const SVG_NS = 'http://www.w3.org/2000/svg';

	/** Elemente ohne eigene Darstellung. */
	private const IGNORED = array( 'title', 'desc', 'metadata', 'defs', 'style', 'clippath', 'mask', 'lineargradient', 'radialgradient', 'filter' );

	/** Vererbte Darstellungswerte (Startwerte laut SVG). */
	private const DEFAULTS = array(
		'fill'            => 'black',
		'stroke'          => 'none',
		'stroke-width'    => '1',
		'stroke-linecap'  => 'butt',
		'stroke-linejoin' => 'miter',
		'fill-rule'       => 'nonzero',
		'fill-opacity'    => '1',
		'stroke-opacity'  => '1',
	);

	/**
	 * Formen.
	 *
	 * @var list<array{string, array<string, string>}>
	 */
	private array $shapes = array();

	/**
	 * Verwendete Farben.
	 *
	 * @var array<string, true>
	 */
	private array $colors = array();

	/**
	 * Regeln aus `<style>`: Klasse → Werte.
	 *
	 * @var array<string, array<string, string>>
	 */
	private array $classes = array();

	/**
	 * Fehlermeldung.
	 *
	 * @var string
	 */
	private string $error = '';

	/**
	 * Liest eine SVG-Datei.
	 *
	 * @param string $svg Inhalt der Datei.
	 * @return array{v: string, e: list<array{string, array<string, string>}>, colors: int}|string Icon oder Fehlermeldung.
	 */
	public static function parse( string $svg ): array|string {
		if ( \strlen( $svg ) > self::MAX_BYTES ) {
			return \__( 'Die Datei ist zu gross (höchstens 100 KB).', 'cf65-blocks' );
		}
		return ( new self() )->run( $svg );
	}

	/**
	 * Ablauf.
	 *
	 * @param string $svg Inhalt der Datei.
	 * @return array{v: string, e: list<array{string, array<string, string>}>, colors: int}|string
	 */
	private function run( string $svg ): array|string {
		$invalid = \__( 'Die Datei ist kein gültiges SVG.', 'cf65-blocks' );
		// Einfacher DOCTYPE (alte Illustrator-Exporte) entfällt; alles andere
		// (Entities, interne DTD) wird abgelehnt.
		$svg = (string) \preg_replace( '/<!DOCTYPE[^>\[]*>/i', '', $svg, 1 );
		if ( ! \class_exists( \DOMDocument::class ) || 1 === \preg_match( '/<!(?:DOCTYPE|ENTITY)/i', $svg ) ) {
			return $invalid;
		}
		$document = new \DOMDocument();
		$previous = \libxml_use_internal_errors( true );
		$loaded   = '' !== \trim( $svg ) && $document->loadXML( \trim( $svg ), LIBXML_NONET );
		\libxml_clear_errors();
		\libxml_use_internal_errors( $previous );
		$root = $document->documentElement;
		// Nach dem Einlesen erneut: andere Zeichenkodierungen umgehen die Textprüfung.
		if ( ! $loaded || null === $root || null !== $document->doctype || 'svg' !== $root->localName || ! self::is_svg( $root ) ) {
			return $invalid;
		}

		$view_box = self::view_box( $root );
		if ( null === $view_box ) {
			return \__( 'Dem SVG fehlt eine gültige Grösse (viewBox).', 'cf65-blocks' );
		}
		$this->read_styles( $root );
		$this->walk( $root, self::DEFAULTS, '', 1.0 );
		if ( '' !== $this->error ) {
			return $this->error;
		}
		if ( array() === $this->shapes ) {
			return \__( 'Das SVG enthält keine sichtbaren Formen.', 'cf65-blocks' );
		}
		return array(
			'v'      => $view_box,
			'e'      => $this->shapes,
			'colors' => \count( $this->colors ),
		);
	}

	/**
	 * Durchläuft Kindelemente und sammelt Formen.
	 *
	 * @param \DOMElement           $element   Element.
	 * @param array<string, string> $inherited Vererbte Werte.
	 * @param string                $transform Transformationen der Eltern.
	 * @param float                 $opacity   Deckkraft der Eltern.
	 */
	private function walk( \DOMElement $element, array $inherited, string $transform, float $opacity ): void {
		$own    = $this->own_styles( $element );
		$styles = $inherited;
		foreach ( \array_keys( self::DEFAULTS ) as $key ) {
			if ( isset( $own[ $key ] ) && 'inherit' !== $own[ $key ] ) {
				$styles[ $key ] = $own[ $key ];
			}
		}
		if ( 'none' === ( $own['display'] ?? '' ) || 'hidden' === ( $own['visibility'] ?? '' ) ) {
			return;
		}
		$opacity *= self::fraction( $own['opacity'] ?? '1' );
		$local    = (string) \preg_replace( '/\s+/', ' ', \trim( $own['transform'] ?? $element->getAttribute( 'transform' ) ) );
		if ( '' !== $local && 'none' !== $local ) {
			$transform = \trim( $transform . ' ' . $local );
			if ( ! IconLibrary::is_valid( 'transform', $transform ) ) {
				$this->error = \__( 'Das SVG enthält eine nicht unterstützte Transformation. Bitte im Grafikprogramm in Pfade umwandeln.', 'cf65-blocks' );
				return;
			}
		}

		$tag = (string) $element->localName;
		if ( isset( IconLibrary::ALLOWED[ $tag ] ) ) {
			$this->add_shape( $element, $tag, $styles, $transform, $opacity );
			return;
		}
		foreach ( $element->childNodes as $child ) {
			if ( '' !== $this->error ) {
				return;
			}
			if ( ! $child instanceof \DOMElement || ! self::is_svg( $child ) ) {
				continue;
			}
			$name = (string) $child->localName;
			if ( 'g' === $name || isset( IconLibrary::ALLOWED[ $name ] ) ) {
				$this->walk( $child, $styles, $transform, $opacity );
			} elseif ( ! \in_array( \strtolower( $name ), self::IGNORED, true ) ) {
				$this->error = \sprintf(
					/* translators: %s: Name eines SVG-Elements. */
					\__( 'Das SVG enthält ein nicht unterstütztes Element (%s). Bitte im Grafikprogramm in Pfade umwandeln.', 'cf65-blocks' ),
					$name
				);
			}
		}
	}

	/**
	 * Übernimmt eine Form.
	 *
	 * @param \DOMElement           $element   Element.
	 * @param string                $tag       Name (aus der Whitelist).
	 * @param array<string, string> $styles    Darstellungswerte.
	 * @param string                $transform Transformationen.
	 * @param float                 $opacity   Deckkraft.
	 */
	private function add_shape( \DOMElement $element, string $tag, array $styles, string $transform, float $opacity ): void {
		$width    = (float) $styles['stroke-width'];
		$filled   = self::visible( $styles['fill'] ) && self::fraction( $styles['fill-opacity'] ) > 0 && 'line' !== $tag;
		$stroked  = self::visible( $styles['stroke'] ) && self::fraction( $styles['stroke-opacity'] ) > 0 && $width > 0;
		$geometry = array();
		foreach ( IconLibrary::ALLOWED[ $tag ] as $attr ) {
			$value = self::compact( $element->getAttribute( $attr ) );
			if ( '' === $value ) {
				continue;
			}
			if ( ! IconLibrary::is_value( $value ) ) {
				$this->error = \__( 'Eine Form im SVG ist zu komplex oder ungültig.', 'cf65-blocks' );
				return;
			}
			$geometry[ $attr ] = $value;
		}
		if ( array() === $geometry || $opacity <= 0 || ( ! $filled && ! $stroked ) ) {
			return;
		}

		$extra = array( 'transform' => $transform );
		if ( $opacity < 1 ) {
			$extra['opacity'] = self::number( $opacity );
		}
		if ( $filled ) {
			$this->add_color( $styles['fill'] );
			$extra['fill-rule']    = $styles['fill-rule'];
			$extra['fill-opacity'] = self::number( self::fraction( $styles['fill-opacity'] ) );
		} else {
			$extra['fill'] = 'none';
		}
		if ( $stroked ) {
			$this->add_color( $styles['stroke'] );
			$extra['stroke']          = 'currentColor';
			$extra['stroke-width']    = self::number( $width );
			$extra['stroke-linecap']  = $styles['stroke-linecap'];
			$extra['stroke-linejoin'] = $styles['stroke-linejoin'];
			$extra['stroke-opacity']  = self::number( self::fraction( $styles['stroke-opacity'] ) );
		}
		foreach ( $extra as $attr => $value ) {
			// Startwerte weglassen; Ungültiges verwirft die Whitelist.
			if ( ( self::DEFAULTS[ $attr ] ?? '' ) !== $value && IconLibrary::is_valid( $attr, $value ) ) {
				$geometry[ $attr ] = $value;
			}
		}
		if ( \count( $this->shapes ) >= self::MAX_SHAPES ) {
			$this->error = \__( 'Das SVG enthält zu viele Formen.', 'cf65-blocks' );
			return;
		}
		$this->shapes[] = array( $tag, $geometry );
	}

	/**
	 * Werte eines Elements: Attribute < Klassen < style="…".
	 *
	 * @param \DOMElement $element Element.
	 * @return array<string, string>
	 */
	private function own_styles( \DOMElement $element ): array {
		$values = array();
		foreach ( array( ...\array_keys( self::DEFAULTS ), 'opacity', 'display', 'visibility' ) as $key ) {
			$value = \strtolower( \trim( $element->getAttribute( $key ) ) );
			if ( '' !== $value ) {
				$values[ $key ] = $value;
			}
		}
		foreach ( (array) \preg_split( '/\s+/', $element->getAttribute( 'class' ) ) as $class ) {
			$values = \array_merge( $values, $this->classes[ $class ] ?? array() );
		}
		return \array_merge( $values, self::declarations( $element->getAttribute( 'style' ) ) );
	}

	/**
	 * Liest einfache Klassenregeln aus `<style>` (Export aus Illustrator).
	 *
	 * @param \DOMElement $root Wurzel.
	 */
	private function read_styles( \DOMElement $root ): void {
		foreach ( $root->getElementsByTagNameNS( '*', 'style' ) as $style ) {
			\preg_match_all( '/([^{}]+)\{([^{}]*)\}/', $style->textContent, $rules, PREG_SET_ORDER );
			foreach ( $rules as $rule ) {
				foreach ( \explode( ',', $rule[1] ) as $selector ) {
					if ( 1 === \preg_match( '/^\.([\w-]+)$/D', \trim( $selector ), $match ) ) {
						$this->classes[ $match[1] ] = \array_merge( $this->classes[ $match[1] ] ?? array(), self::declarations( $rule[2] ) );
					}
				}
			}
		}
	}

	/**
	 * CSS-Deklarationen als Map.
	 *
	 * @param string $css Deklarationen.
	 * @return array<string, string>
	 */
	private static function declarations( string $css ): array {
		$values = array();
		foreach ( \explode( ';', $css ) as $declaration ) {
			$parts = \explode( ':', $declaration, 2 );
			if ( 2 === \count( $parts ) ) {
				$key = \strtolower( \trim( $parts[0] ) );
				// Gross-/Kleinschreibung ist nur bei Transformationen wichtig (skewX).
				$values[ $key ] = 'transform' === $key ? \trim( $parts[1] ) : \strtolower( \trim( $parts[1] ) );
			}
		}
		return $values;
	}

	/**
	 * Die viewBox, ersatzweise aus Breite und Höhe.
	 *
	 * @param \DOMElement $root Wurzel.
	 */
	private static function view_box( \DOMElement $root ): ?string {
		$parts = (array) \preg_split( '/[\s,]+/', \trim( $root->getAttribute( 'viewBox' ) ) );
		if ( 4 !== \count( $parts ) ) {
			$parts = array( '0', '0' );
			foreach ( array( 'width', 'height' ) as $attr ) {
				$parts[] = (string) \preg_replace( '/px$/Di', '', \trim( $root->getAttribute( $attr ) ) );
			}
		}
		foreach ( $parts as $index => $part ) {
			if ( ! \is_numeric( $part ) ) {
				return null;
			}
			$parts[ $index ] = self::number( (float) $part );
		}
		$view_box = \implode( ' ', $parts );
		return IconLibrary::is_view_box( $view_box ) ? $view_box : null;
	}

	/**
	 * Merkt sich eine Farbe (Schwarz und currentColor gelten als dieselbe).
	 *
	 * @param string $color Farbe.
	 */
	private function add_color( string $color ): void {
		$black = array( 'black', '#000', '#000000', 'currentcolor' );

		$this->colors[ \in_array( $color, $black, true ) ? 'black' : $color ] = true;
	}

	/**
	 * Ob eine Füllung oder Kontur sichtbar ist.
	 *
	 * @param string $paint Wert.
	 */
	private static function visible( string $paint ): bool {
		return ! \in_array( $paint, array( 'none', 'transparent' ), true );
	}

	/**
	 * Deckkraft 0–1.
	 *
	 * @param string $value Wert.
	 */
	private static function fraction( string $value ): float {
		$number = (float) $value;
		return \max( 0.0, \min( 1.0, \str_ends_with( $value, '%' ) ? $number / 100 : $number ) );
	}

	/**
	 * Zahl mit höchstens drei Nachkommastellen, ohne Exponent.
	 *
	 * @param float $value Zahl.
	 */
	private static function number( float $value ): string {
		$text = \number_format( $value, 3, '.', '' );
		$text = \rtrim( \rtrim( $text, '0' ), '.' );
		return '-0' === $text ? '0' : $text;
	}

	/**
	 * Vereinheitlicht Leer- und Pluszeichen in Geometriewerten.
	 *
	 * @param string $value Wert.
	 */
	private static function compact( string $value ): string {
		$value = (string) \preg_replace( '/(?<=\d|\.)([eE])\+/', '$1', $value );
		return \trim( (string) \preg_replace( '/[\s+]+/', ' ', $value ) );
	}

	/**
	 * Ob ein Element zu SVG gehört (auch ohne Namensraum).
	 *
	 * @param \DOMElement $element Element.
	 */
	private static function is_svg( \DOMElement $element ): bool {
		return \in_array( $element->namespaceURI, array( null, '', self::SVG_NS ), true ) && ! \str_contains( $element->nodeName, 'sodipodi:' );
	}
}
