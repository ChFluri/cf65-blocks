<?php
/**
 * Eigenes CSS pro Block (UMSETZPLAN Kap. 4.4, E16): prüft das Attribut
 * `customCss` und begrenzt jede Regel auf die Blockinstanz (`.cf65-<id>`).
 *
 * Gespeichert wird der Text, wie er eingegeben wurde; geprüft wird bei jeder
 * Ausgabe. Das Ergebnis ist neu zusammengesetzt und enthält nur, was
 * ausdrücklich erlaubt ist:
 *
 * - Regeln `selektor { eigenschaft: wert }`, ohne Verschachtelung
 * - `&` am Anfang eines Selektors steht für den Block selbst, sonst wird
 *   innerhalb des Blocks gesucht
 * - `@media` (eine Ebene); alle anderen At-Regeln entfallen
 * - `url()` nur mit Pfaden der eigenen Website
 *
 * Spiegel: src/advanced/custom-css.js. Beide müssen byte-identisches CSS
 * erzeugen (tests/fixtures/advanced/custom-css.json).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Advanced;

use Cf65\Blocks\Security\Sanitizer;

/**
 * Prüft und begrenzt eigenes CSS.
 */
final class CustomCss {

	public const ATTRIBUTE = 'customCss';

	/** Maximale Länge in Bytes. */
	public const MAX_BYTES = 20000;

	/** Markiert ausgelagerte Zeichenketten; in der Eingabe verboten. */
	private const MARK = "\x01";

	private const WHITESPACE = " \t\n";

	/** Kommentar oder vollständige Zeichenkette (von links gelesen). */
	private const COMMENT_OR_STRING = '~/\*.*?(?:\*/|$)|"[^"\\\\\n]*+(?:\\\\[^\n][^"\\\\\n]*+)*+"|\'[^\'\\\\\n]*+(?:\\\\[^\n][^\'\\\\\n]*+)*+\'~sD';

	private const SELECTOR = '~^[A-Za-z0-9 _.#:\[\]()=^$*+>\~,\x01-]+$~D';

	private const MEDIA = '~^@media[ (][A-Za-z0-9 ():,./=>%+-]*$~iD';

	private const PROPERTY = '~^(?:--[A-Za-z0-9_-]+|-?[A-Za-z][A-Za-z-]*)$~D';

	private const VALUE = '~^[A-Za-z0-9 _.,#%()+*/!\[\]\x01-]+$~D';

	private const URL = '~^(?!//)[A-Za-z0-9_./?=&%#\~+@,-]+$~D';

	private const URL_FUNCTION = '~(?<![A-Za-z0-9_-])url\( ?(\x01[0-9]+\x01|[A-Za-z0-9_./?=&%#\~+@,-]+) ?\)~i';

	/** Funktionen, die Dateien laden oder Code ausführen können. */
	private const BLOCKED_FUNCTION = '~(?<![A-Za-z0-9_])(?:url|src|image|image-set|-webkit-image-set|expression|paint|element) ?\(~i';

	private const BLOCKED_PROPERTY = '~^(?:behavior|-ms-behavior|-moz-binding)$~iD';

	/**
	 * Ausgelagerte Zeichenketten.
	 *
	 * @var list<string>
	 */
	private array $strings = array();

	/**
	 * Konstruktor.
	 *
	 * @param string $scope Selektor des Blocks.
	 */
	private function __construct( private readonly string $scope ) {}

	/**
	 * Geprüftes, auf den Block begrenztes CSS.
	 *
	 * @param mixed $unique_id Block-ID.
	 * @param mixed $css       Eingabe (unvertrauenswürdig).
	 * @return string CSS oder leerer String.
	 */
	public static function scope( mixed $unique_id, mixed $css ): string {
		$id = Sanitizer::unique_id( $unique_id );
		return null === $id ? '' : self::scope_to( '.cf65-' . $id, $css );
	}

	/**
	 * Geprüftes CSS, begrenzt auf einen festen Selektor (z. B. die Klasse
	 * eines Blocktyps).
	 *
	 * @param string $scope Selektor (vom Aufrufer, nie aus der Eingabe).
	 * @param mixed  $css   Eingabe (unvertrauenswürdig).
	 * @return string CSS oder leerer String.
	 */
	public static function scope_to( string $scope, mixed $css ): string {
		if ( null === self::sanitize( $css ) || ! \is_string( $css ) ) {
			return '';
		}
		return ( new self( $scope ) )->convert( $css );
	}

	/**
	 * Prüfung beim Speichern: nur Typ, Länge und Steuerzeichen. Der Text
	 * selbst bleibt, wie er ist (auch Kommentare und halbfertige Regeln).
	 *
	 * @param mixed $css Eingabe.
	 * @return string|null Null = entfernen.
	 */
	public static function sanitize( mixed $css ): ?string {
		if (
			! \is_string( $css ) || '' === $css || \strlen( $css ) > self::MAX_BYTES
			|| 1 !== \preg_match( '//u', $css )
			|| 1 === \preg_match( '/[\x00-\x08\x0b\x0e-\x1f\x7f]/', $css )
		) {
			return null;
		}
		return $css;
	}

	/**
	 * Wandelt die ganze Eingabe um.
	 *
	 * @param string $css Eingabe.
	 */
	private function convert( string $css ): string {
		$text = \str_replace( array( "\r\n", "\r", "\f" ), "\n", $css );
		// Danach enthält der Text keine Kommentare und Zeichenketten mehr:
		// Klammern und Strichpunkte sind immer Syntax.
		$text = \preg_replace_callback(
			self::COMMENT_OR_STRING,
			function ( array $found ): string {
				if ( \str_starts_with( $found[0], '/' ) ) {
					return ' ';
				}
				$this->strings[] = $found[0];
				return self::MARK . ( \count( $this->strings ) - 1 ) . self::MARK;
			},
			$text
		);
		if ( null === $text ) {
			return '';
		}
		return $this->restore( $this->rules( $text, true ) );
	}

	/**
	 * Liste von Regeln.
	 *
	 * @param string $text  Text ohne Zeichenketten.
	 * @param bool   $media `@media` erlaubt.
	 */
	private function rules( string $text, bool $media ): string {
		$out    = '';
		$offset = 0;
		$length = \strlen( $text );
		while ( $offset < $length ) {
			$position = $offset + \strcspn( $text, '{};', $offset );
			if ( $position >= $length ) {
				break;
			}
			if ( '{' !== $text[ $position ] ) {
				$offset = $position + 1;
				continue;
			}
			$end = self::closing( $text, $position );
			if ( null === $end ) {
				break;
			}
			$out   .= $this->rule(
				self::collapse( \substr( $text, $offset, $position - $offset ) ),
				\substr( $text, $position + 1, $end - $position - 1 ),
				$media
			);
			$offset = $end + 1;
		}
		return $out;
	}

	/**
	 * Position der schliessenden Klammer.
	 *
	 * @param string $text Text.
	 * @param int    $open Position von `{`.
	 */
	private static function closing( string $text, int $open ): ?int {
		$depth    = 0;
		$position = $open;
		$length   = \strlen( $text );
		while ( $position < $length ) {
			if ( '{' === $text[ $position ] ) {
				++$depth;
			} elseif ( '}' === $text[ $position ] ) {
				--$depth;
				if ( 0 === $depth ) {
					return $position;
				}
			}
			++$position;
		}
		return null;
	}

	/**
	 * Eine Regel.
	 *
	 * @param string $prelude Selektor bzw. At-Regel.
	 * @param string $body    Inhalt der Klammern.
	 * @param bool   $media   `@media` erlaubt.
	 */
	private function rule( string $prelude, string $body, bool $media ): string {
		if ( \str_starts_with( $prelude, '@' ) ) {
			if ( ! $media || 1 !== \preg_match( self::MEDIA, $prelude ) || ! self::balanced( $prelude ) ) {
				return '';
			}
			$inner = $this->rules( $body, false );
			return '' === $inner ? '' : $prelude . '{' . $inner . '}';
		}
		if ( \str_contains( $body, '{' ) ) {
			return '';
		}
		$selector = $this->selectors( $prelude );
		if ( null === $selector ) {
			return '';
		}
		$declarations = array();
		foreach ( \explode( ';', $body ) as $part ) {
			$declaration = $this->declaration( self::collapse( $part ) );
			if ( null !== $declaration ) {
				$declarations[] = $declaration;
			}
		}
		return array() === $declarations ? '' : $selector . '{' . \implode( ';', $declarations ) . '}';
	}

	/**
	 * Selektorliste, jeder Selektor auf den Block begrenzt.
	 *
	 * @param string $prelude Selektoren.
	 * @return string|null Null = ungültig.
	 */
	private function selectors( string $prelude ): ?string {
		$out   = array();
		$parts = array( '' );
		$depth = 0;
		foreach ( \str_split( $prelude ) as $char ) {
			if ( '(' === $char || '[' === $char ) {
				++$depth;
			} elseif ( ')' === $char || ']' === $char ) {
				--$depth;
			}
			if ( ',' === $char && 0 === $depth ) {
				$parts[] = '';
			} else {
				$parts[ \count( $parts ) - 1 ] .= $char;
			}
		}
		foreach ( $parts as $part ) {
			$selector = $this->selector( \trim( $part, self::WHITESPACE ) );
			if ( null === $selector ) {
				return null;
			}
			$out[] = $selector;
		}
		return \implode( ',', $out );
	}

	/**
	 * Ein Selektor.
	 *
	 * @param string $selector Selektor.
	 */
	private function selector( string $selector ): ?string {
		$own  = \str_starts_with( $selector, '&' );
		$rest = $own ? \substr( $selector, 1 ) : $selector;
		if ( '' === $rest ) {
			return $own ? $this->scope : null;
		}
		if ( 1 !== \preg_match( self::SELECTOR, $rest ) || ! self::balanced( $rest ) || ! $this->safe_strings( $rest ) ) {
			return null;
		}
		if ( ! $own ) {
			// `+ .x` und `~ .x` würden Geschwister des Blocks treffen.
			return 1 === \preg_match( '/^[+~]/', $rest ) ? null : $this->scope . ' ' . $rest;
		}
		// `&-x` würde die Klasse des Blocks verlängern.
		if ( 1 === \preg_match( '/^[A-Za-z0-9_*\x01-]/', $rest ) ) {
			return null;
		}
		return self::leaves_block( $rest ) ? null : $this->scope . $rest;
	}

	/**
	 * Führt der erste Kombinator nach `&` zu einem Geschwister des Blocks?
	 *
	 * @param string $rest Selektor nach `&`.
	 */
	private static function leaves_block( string $rest ): bool {
		$depth = 0;
		$chars = \str_split( $rest );
		foreach ( $chars as $index => $char ) {
			if ( '(' === $char || '[' === $char ) {
				++$depth;
			} elseif ( ')' === $char || ']' === $char ) {
				--$depth;
			} elseif ( 0 === $depth && \str_contains( ' >+~', $char ) ) {
				return 1 === \preg_match( '/^[ >]*[+~]/', \substr( $rest, $index ) );
			}
		}
		return false;
	}

	/**
	 * Eine Deklaration.
	 *
	 * @param string $text `eigenschaft: wert`.
	 * @return string|null Null = ungültig.
	 */
	private function declaration( string $text ): ?string {
		$colon = \strpos( $text, ':' );
		if ( false === $colon ) {
			return null;
		}
		$property = \rtrim( \substr( $text, 0, $colon ), self::WHITESPACE );
		$value    = \ltrim( \substr( $text, $colon + 1 ), self::WHITESPACE );
		if ( 1 !== \preg_match( self::PROPERTY, $property ) || 1 === \preg_match( self::BLOCKED_PROPERTY, $property ) ) {
			return null;
		}
		// Erlaubte url() ausblenden; was danach noch lädt, ist verboten.
		$rest = \preg_replace_callback(
			self::URL_FUNCTION,
			fn ( array $found ): string => $this->is_local( $found[1] ) ? 'none' : $found[0],
			$value
		);
		if (
			null === $rest || 1 !== \preg_match( self::VALUE, $rest ) || 1 === \preg_match( self::BLOCKED_FUNCTION, $rest )
			|| ! self::balanced( $rest ) || ! $this->safe_strings( $value )
		) {
			return null;
		}
		return $property . ':' . $value;
	}

	/**
	 * Zeigt eine url() auf die eigene Website?
	 *
	 * @param string $target Pfad oder Verweis auf eine Zeichenkette.
	 */
	private function is_local( string $target ): bool {
		if ( \str_starts_with( $target, self::MARK ) ) {
			$target = \substr( $this->strings[ (int) \trim( $target, self::MARK ) ], 1, -1 );
		}
		return 1 === \preg_match( self::URL, $target );
	}

	/**
	 * Keine Zeichenkette mit `<` (Ausbruch aus dem Style-Element).
	 *
	 * @param string $text Text mit Verweisen.
	 */
	private function safe_strings( string $text ): bool {
		return ! \str_contains( $this->restore( $text ), '<' );
	}

	/**
	 * Setzt ausgelagerte Zeichenketten wieder ein.
	 *
	 * @param string $text Text mit Verweisen.
	 */
	private function restore( string $text ): string {
		return (string) \preg_replace_callback(
			'/\x01([0-9]+)\x01/',
			fn ( array $found ): string => $this->strings[ (int) $found[1] ] ?? '',
			$text
		);
	}

	/**
	 * Runde und eckige Klammern paarweise.
	 *
	 * @param string $text Text.
	 */
	private static function balanced( string $text ): bool {
		$stack = array();
		foreach ( \str_split( $text ) as $char ) {
			if ( '(' === $char || '[' === $char ) {
				$stack[] = '(' === $char ? ')' : ']';
			} elseif ( ( ')' === $char || ']' === $char ) && \array_pop( $stack ) !== $char ) {
				return false;
			}
		}
		return array() === $stack;
	}

	/**
	 * Leerraum zusammenfassen.
	 *
	 * @param string $text Text.
	 */
	private static function collapse( string $text ): string {
		return \trim( (string) \preg_replace( '/[ \t\n]+/', ' ', $text ), self::WHITESPACE );
	}
}
