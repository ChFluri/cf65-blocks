<?php
/**
 * Motion Effects (UMSETZPLAN Kap. 4.5): Attribut `cf65Motion` prüfen und in
 * Klassen und CSS-Variablen für das äussere Element übersetzen.
 *
 * - Einblenden (`entrance`): Startwerte aus einer Vorlage oder eigenen
 *   Werten, Dauer, Verzögerung, Easing. CSS hält den Block im Startzustand,
 *   bis das Skript ihn beim Sichtbarwerden startet (assets: src/advanced).
 * - Scrollen (`scroll`): Verschieben, Drehen, Deckkraft, Skalieren und
 *   Unschärfe über den Weg des Blocks durch das Fenster (CSS
 *   `animation-timeline: view()`, sonst Skript).
 * - Pro Gerät abschaltbar; „Bewegung reduzieren“ schaltet alles ab (CSS).
 *
 * Spiegel: src/advanced/motion.js (gemeinsame Fälle:
 * tests/fixtures/motion/cases.json).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Advanced;

use Cf65\Blocks\Security\Sanitizer;

/**
 * Prüfung und Ausgabe der Bewegungseffekte.
 */
final class Motion {

	public const ATTRIBUTE = 'cf65Motion';

	public const TYPES = array( 'entrance', 'scroll' );

	public const DEVICES = array( 'desktop', 'tablet', 'mobile' );

	/**
	 * Vorlagen fürs Einblenden: Startwerte (x, y, scale, rotate, opacity).
	 */
	public const PRESETS = array(
		'fade'        => array( 'opacity' => 0 ),
		'from-bottom' => array(
			'y'       => '40px',
			'opacity' => 0,
		),
		'from-top'    => array(
			'y'       => '-40px',
			'opacity' => 0,
		),
		'from-left'   => array(
			'x'       => '-40px',
			'opacity' => 0,
		),
		'from-right'  => array(
			'x'       => '40px',
			'opacity' => 0,
		),
		'zoom-in'     => array(
			'scale'   => 0.8,
			'opacity' => 0,
		),
		'zoom-out'    => array(
			'scale'   => 1.2,
			'opacity' => 0,
		),
		'rotate'      => array(
			'rotate'  => -15,
			'opacity' => 0,
		),
		'custom'      => array(),
	);

	public const DEFAULT_PRESET = 'from-bottom';

	/** Easing → CSS-Wert. */
	public const EASINGS = array(
		'ease-out'    => 'ease-out',
		'ease'        => 'ease',
		'ease-in'     => 'ease-in',
		'ease-in-out' => 'ease-in-out',
		'linear'      => 'linear',
		'back'        => 'cubic-bezier(.34,1.56,.64,1)',
	);

	public const MODES = array( 'in', 'out', 'in-out' );

	public const DEFAULT_DURATION = 600;

	/**
	 * Zahlen-Felder: Name → [min, max, ganzzahlig].
	 */
	private const NUMBERS = array(
		'scale'            => array( 0.0, 3.0, false ),
		'rotate'           => array( -360.0, 360.0, false ),
		'opacity'          => array( 0.0, 1.0, false ),
		'duration'         => array( 100.0, 5000.0, true ),
		'delay'            => array( 0.0, 5000.0, true ),
		'scrollX'          => array( -500.0, 500.0, true ),
		'scrollY'          => array( -500.0, 500.0, true ),
		'scrollRotate'     => array( -360.0, 360.0, true ),
		'scrollScaleValue' => array( 0.1, 3.0, false ),
		'scrollBlurValue'  => array( 1.0, 50.0, true ),
	);

	/**
	 * Felder je Typ (Reihenfolge der normalisierten Ausgabe).
	 */
	private const FIELDS = array(
		'entrance' => array( 'preset', 'x', 'y', 'scale', 'rotate', 'opacity', 'duration', 'delay', 'easing' ),
		'scroll'   => array( 'scrollX', 'scrollY', 'scrollRotate', 'scrollOpacity', 'scrollScale', 'scrollScaleValue', 'scrollBlur', 'scrollBlurValue' ),
	);

	/**
	 * Normalisiert das Attribut. Unbekannte oder ungültige Felder entfallen.
	 *
	 * @param mixed $value Rohwert.
	 * @return array<string, mixed>|null Null = entfernen.
	 */
	public static function sanitize( mixed $value ): ?array {
		if ( ! \is_array( $value ) || \array_is_list( $value ) ) {
			return null;
		}
		$type = $value['type'] ?? null;
		if ( ! \is_string( $type ) || ! \in_array( $type, self::TYPES, true ) ) {
			return null;
		}

		$clean = array( 'type' => $type );
		foreach ( self::FIELDS[ $type ] as $field ) {
			if ( ! \array_key_exists( $field, $value ) ) {
				continue;
			}
			$item = self::field( $field, $value[ $field ] );
			if ( null !== $item ) {
				$clean[ $field ] = $item;
			}
		}

		if ( \is_array( $value['off'] ?? null ) && \array_is_list( $value['off'] ) ) {
			$list = $value['off'];
			$off  = \array_values( \array_filter( self::DEVICES, static fn ( string $device ): bool => \in_array( $device, $list, true ) ) );
			if ( \count( $off ) === \count( self::DEVICES ) ) {
				return null;
			}
			if ( array() !== $off ) {
				$clean['off'] = $off;
			}
		}
		return $clean;
	}

	/**
	 * Klassen und Inline-Variablen für das äussere Element.
	 *
	 * @param mixed $value Rohwert des Attributs.
	 * @return array{classes: list<string>, style: string}|null Null = kein Effekt.
	 */
	public static function output( mixed $value ): ?array {
		$motion = self::sanitize( $value );
		if ( null === $motion ) {
			return null;
		}
		if ( 'entrance' === $motion['type'] ) {
			$vars    = self::entrance_vars( $motion );
			$classes = array( 'cf65-motion-in' );
		} else {
			$vars = self::scroll_vars( $motion );
			if ( null === $vars ) {
				return null;
			}
			$classes = array( 'cf65-motion-scroll' );
		}
		foreach ( \is_array( $motion['off'] ?? null ) ? $motion['off'] : array() as $device ) {
			$classes[] = 'cf65-motion-off-' . $device;
		}

		$style = array();
		foreach ( $vars as $name => $css ) {
			$style[] = $name . ':' . $css;
		}
		return array(
			'classes' => $classes,
			'style'   => \implode( ';', $style ),
		);
	}

	/**
	 * Variablen fürs Einblenden (nur Abweichungen von den CSS-Standards).
	 *
	 * @param array<string, mixed> $motion Normalisiert.
	 * @return array<string, string>
	 */
	private static function entrance_vars( array $motion ): array {
		$preset = \is_string( $motion['preset'] ?? null ) ? $motion['preset'] : self::DEFAULT_PRESET;
		$start  = 'custom' === $preset
			? array(
				'x'       => $motion['x'] ?? null,
				'y'       => $motion['y'] ?? null,
				'scale'   => $motion['scale'] ?? null,
				'rotate'  => $motion['rotate'] ?? null,
				'opacity' => $motion['opacity'] ?? 0,
			)
			: self::PRESETS[ $preset ];

		$vars = array();
		if ( \is_string( $start['x'] ?? null ) && '0' !== $start['x'] ) {
			$vars['--cf65-m-x'] = $start['x'];
		}
		if ( \is_string( $start['y'] ?? null ) && '0' !== $start['y'] ) {
			$vars['--cf65-m-y'] = $start['y'];
		}
		if ( self::is_number( $start['scale'] ?? null ) && 1.0 !== (float) $start['scale'] ) {
			$vars['--cf65-m-scale'] = self::format( $start['scale'] );
		}
		if ( self::is_number( $start['rotate'] ?? null ) && 0.0 !== (float) $start['rotate'] ) {
			$vars['--cf65-m-rotate'] = self::format( $start['rotate'] ) . 'deg';
		}
		if ( self::is_number( $start['opacity'] ?? null ) && 1.0 !== (float) $start['opacity'] ) {
			$vars['--cf65-m-opacity'] = self::format( $start['opacity'] );
		}
		if ( \is_int( $motion['duration'] ?? null ) && self::DEFAULT_DURATION !== $motion['duration'] ) {
			$vars['--cf65-m-duration'] = $motion['duration'] . 'ms';
		}
		if ( \is_int( $motion['delay'] ?? null ) && $motion['delay'] > 0 ) {
			$vars['--cf65-m-delay'] = $motion['delay'] . 'ms';
		}
		$easing = \is_string( $motion['easing'] ?? null ) ? $motion['easing'] : 'ease-out';
		if ( 'ease-out' !== $easing ) {
			$vars['--cf65-m-easing'] = self::EASINGS[ $easing ];
		}
		return $vars;
	}

	/**
	 * Variablen fürs Scrollen; null ohne aktiven Effekt.
	 *
	 * @param array<string, mixed> $motion Normalisiert.
	 * @return array<string, string>|null
	 */
	private static function scroll_vars( array $motion ): ?array {
		$names = array();
		$vars  = array();

		$x = \is_int( $motion['scrollX'] ?? null ) ? $motion['scrollX'] : 0;
		$y = \is_int( $motion['scrollY'] ?? null ) ? $motion['scrollY'] : 0;
		if ( 0 !== $x || 0 !== $y ) {
			$names[] = 'cf65-ms-move';
			if ( 0 !== $x ) {
				$vars['--cf65-s-x0'] = $x . 'px';
				$vars['--cf65-s-x1'] = ( -$x ) . 'px';
			}
			if ( 0 !== $y ) {
				$vars['--cf65-s-y0'] = $y . 'px';
				$vars['--cf65-s-y1'] = ( -$y ) . 'px';
			}
		}

		$rotate = \is_int( $motion['scrollRotate'] ?? null ) ? $motion['scrollRotate'] : 0;
		if ( 0 !== $rotate ) {
			$names[]             = 'cf65-ms-rotate';
			$vars['--cf65-s-r0'] = ( -$rotate ) . 'deg';
			$vars['--cf65-s-r1'] = $rotate . 'deg';
		}

		if ( \is_string( $motion['scrollOpacity'] ?? null ) ) {
			$names[] = 'cf65-ms-fade-' . $motion['scrollOpacity'];
		}
		if ( \is_string( $motion['scrollScale'] ?? null ) ) {
			$names[]                = 'cf65-ms-scale-' . $motion['scrollScale'];
			$vars['--cf65-s-scale'] = self::format( $motion['scrollScaleValue'] ?? 0.8 );
		}
		if ( \is_string( $motion['scrollBlur'] ?? null ) ) {
			$names[]               = 'cf65-ms-blur-' . $motion['scrollBlur'];
			$vars['--cf65-s-blur'] = ( $motion['scrollBlurValue'] ?? 8 ) . 'px';
		}

		if ( array() === $names ) {
			return null;
		}
		return array( '--cf65-s-anim' => \implode( ',', $names ) ) + $vars;
	}

	/**
	 * Prüft ein einzelnes Feld.
	 *
	 * @param string $field Feldname.
	 * @param mixed  $value Rohwert.
	 */
	private static function field( string $field, mixed $value ): mixed {
		if ( isset( self::NUMBERS[ $field ] ) ) {
			if ( ! self::is_number( $value ) ) {
				return null;
			}
			[ $min, $max, $integer ] = self::NUMBERS[ $field ];
			$number                  = \max( $min, \min( $max, (float) $value ) );
			if ( $integer ) {
				return (int) \round( $number );
			}
			// Ganze Zahlen als int (wie JSON in JS: 1 statt 1.0).
			return \floor( $number ) === $number ? (int) $number : $number;
		}
		if ( 'x' === $field || 'y' === $field ) {
			return Sanitizer::length( $value );
		}
		if ( ! \is_string( $value ) ) {
			return null;
		}
		$allowed = match ( $field ) {
			'preset'                                     => \array_keys( self::PRESETS ),
			'easing'                                     => \array_keys( self::EASINGS ),
			'scrollOpacity', 'scrollScale', 'scrollBlur' => self::MODES,
			default                                      => array(),
		};
		return \in_array( $value, $allowed, true ) ? $value : null;
	}

	/**
	 * Endliche Zahl (int oder float).
	 *
	 * @param mixed $value Wert.
	 * @phpstan-assert-if-true int|float $value
	 */
	private static function is_number( mixed $value ): bool {
		return \is_int( $value ) || ( \is_float( $value ) && \is_finite( $value ) );
	}

	/**
	 * Zahl für CSS: höchstens drei Nachkommastellen, ohne Nullen am Ende
	 * (wie `Number( n.toFixed( 3 ) ).toString()` in JS).
	 *
	 * @param mixed $value Zahl.
	 */
	public static function format( mixed $value ): string {
		$text = \number_format( self::is_number( $value ) ? (float) $value : 0.0, 3, '.', '' );
		$text = \rtrim( \rtrim( $text, '0' ), '.' );
		return '-0' === $text ? '0' : $text;
	}
}
