<?php
/**
 * Serverseitiges Rendern von cf65/countdown (dynamischer Block, speichert
 * kein HTML; UMSETZPLAN Kap. 2.2, Ausnahme „Countdown-Serverzeit“).
 *
 * Zieldatum = Datum/Uhrzeit in der Zeitzone der Website. Die Restzeit wird
 * beim Seitenaufruf berechnet (ohne JavaScript bleibt sie stehen); im
 * Browser tickt sie weiter (Store `cf65/countdown`,
 * src/blocks/countdown/view.js) und korrigiert dabei auch zwischengespeicherte
 * Seiten. Nach Ablauf: bei 0 stehen bleiben, Text anzeigen oder Block
 * ausblenden.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Blocks;

use Cf65\Blocks\Security\Sanitizer;

/**
 * Render-Callback für den Countdown.
 */
final class CountdownRenderer {

	public const BLOCK = 'cf65/countdown';

	public const STORE = 'cf65/countdown';

	/** Einheiten in Reihenfolge mit ihrer Länge in Sekunden. */
	public const UNITS = array(
		'days'    => 86400,
		'hours'   => 3600,
		'minutes' => 60,
		'seconds' => 1,
	);

	public const EXPIRY = array( 'zero', 'text', 'hide' );

	/** Maximale Länge des Ablauftexts. */
	private const MAX_TEXT = 300;

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_filter( 'block_type_metadata_settings', array( $this, 'add_render_callback' ), 10, 2 );
	}

	/**
	 * Render-Callback bei der Registrierung aus block.json ergänzen.
	 *
	 * @param array<mixed> $settings Einstellungen des Blocktyps.
	 * @param array<mixed> $metadata block.json.
	 * @return array<mixed>
	 */
	public function add_render_callback( array $settings, array $metadata ): array {
		if ( self::BLOCK === ( $metadata['name'] ?? null ) ) {
			$settings['render_callback'] = array( $this, 'render' );
		}
		return $settings;
	}

	/**
	 * Zielzeitpunkt (Unix-Sekunden) oder null.
	 *
	 * @param mixed         $date     Attribut `date` (z. B. `2027-01-01T09:30:00`, ohne Zeitzone).
	 * @param \DateTimeZone $timezone Zeitzone der Website.
	 */
	public static function target( mixed $date, \DateTimeZone $timezone ): ?int {
		if ( ! \is_string( $date ) || 1 !== \preg_match( '/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/', $date ) ) {
			return null;
		}
		$format = 16 === \strlen( $date ) ? '!Y-m-d\TH:i' : '!Y-m-d\TH:i:s';
		$time   = \DateTimeImmutable::createFromFormat( $format, $date, $timezone );
		$errors = \DateTimeImmutable::getLastErrors();
		if ( false === $time || ( \is_array( $errors ) && ( $errors['warning_count'] > 0 || $errors['error_count'] > 0 ) ) ) {
			return null;
		}
		return $time->getTimestamp();
	}

	/**
	 * Angezeigte Einheiten (mindestens eine; sonst alle).
	 *
	 * @param array<mixed> $attributes Attribute.
	 * @return list<string>
	 */
	public static function units( array $attributes ): array {
		$units = array();
		foreach ( \array_keys( self::UNITS ) as $unit ) {
			if ( false !== ( $attributes[ 'show' . \ucfirst( $unit ) ] ?? true ) ) {
				$units[] = $unit;
			}
		}
		return array() === $units ? \array_keys( self::UNITS ) : $units;
	}

	/**
	 * Restzeit auf die Einheiten verteilen; die grösste nimmt auf, was
	 * fehlende grössere Einheiten nicht zeigen (z. B. 50 Stunden ohne Tage).
	 *
	 * @param int      $remaining Restzeit in Sekunden.
	 * @param string[] $units     Einheiten.
	 * @return array<string, int>
	 */
	public static function split( int $remaining, array $units ): array {
		$rest  = \max( 0, $remaining );
		$parts = array();
		foreach ( self::UNITS as $unit => $seconds ) {
			if ( ! \in_array( $unit, $units, true ) ) {
				continue;
			}
			$parts[ $unit ] = \intdiv( $rest, $seconds );
			$rest          -= $parts[ $unit ] * $seconds;
		}
		return $parts;
	}

	/**
	 * Zahl für die Anzeige: Tage ohne, alle anderen mit führender Null.
	 *
	 * @param string $unit  Einheit.
	 * @param int    $value Wert.
	 */
	public static function pad( string $unit, int $value ): string {
		return 'days' === $unit ? (string) $value : \str_pad( (string) $value, 2, '0', STR_PAD_LEFT );
	}

	/**
	 * Verhalten nach Ablauf.
	 *
	 * @param mixed $expiry Attribut `expiry`.
	 */
	public static function expiry( mixed $expiry ): string {
		return \is_string( $expiry ) && \in_array( $expiry, self::EXPIRY, true ) ? $expiry : 'zero';
	}

	/**
	 * Bezeichnung einer Einheit (Einzahl/Mehrzahl).
	 *
	 * @param string $unit  Einheit.
	 * @param int    $value Wert.
	 */
	public static function label( string $unit, int $value ): string {
		$forms = self::labels()[ $unit ] ?? array( '', '' );
		return 1 === $value ? $forms[0] : $forms[1];
	}

	/**
	 * Bezeichnungen aller Einheiten (Einzahl, Mehrzahl) – auch für das
	 * Frontend-Skript.
	 *
	 * @return array<string, array{0: string, 1: string}>
	 */
	public static function labels(): array {
		return array(
			'days'    => array( \__( 'Tag', 'cf65-blocks' ), \__( 'Tage', 'cf65-blocks' ) ),
			'hours'   => array( \__( 'Stunde', 'cf65-blocks' ), \__( 'Stunden', 'cf65-blocks' ) ),
			'minutes' => array( \__( 'Minute', 'cf65-blocks' ), \__( 'Minuten', 'cf65-blocks' ) ),
			'seconds' => array( \__( 'Sekunde', 'cf65-blocks' ), \__( 'Sekunden', 'cf65-blocks' ) ),
		);
	}

	/**
	 * Ablauftext als reiner Text (leer: Standardtext).
	 *
	 * @param mixed $text Attribut `expiredText`.
	 */
	public static function expired_text( mixed $text ): string {
		$text = \is_string( $text ) ? \trim( \wp_strip_all_tags( $text ) ) : '';
		return '' === $text ? \__( 'Abgelaufen.', 'cf65-blocks' ) : \mb_substr( $text, 0, self::MAX_TEXT );
	}

	/**
	 * Abgeleiteter Zustand für das serverseitige Rendern der Direktiven
	 * (Spiegel der Getter in view.js) und Bezeichnungen für das Skript.
	 */
	private static function register_state(): void {
		static $done = false;
		if ( $done ) {
			return;
		}
		$done  = true;
		$value = static function (): int {
			$context = \wp_interactivity_get_context( self::STORE );
			$unit    = \is_string( $context['unit'] ?? null ) ? $context['unit'] : '';
			$units   = \is_array( $context['units'] ?? null ) ? \array_values( \array_filter( $context['units'], 'is_string' ) ) : array();
			$parts   = self::split( (int) ( $context['remaining'] ?? 0 ), $units );
			return $parts[ $unit ] ?? 0;
		};
		\wp_interactivity_state(
			self::STORE,
			array(
				'labels' => self::labels(),
				'number' => static function () use ( $value ): string {
					$context = \wp_interactivity_get_context( self::STORE );
					return self::pad( (string) ( $context['unit'] ?? '' ), $value() );
				},
				'label'  => static function () use ( $value ): string {
					$context = \wp_interactivity_get_context( self::STORE );
					return self::label( (string) ( $context['unit'] ?? '' ), $value() );
				},
			)
		);
	}

	/**
	 * Render-Callback.
	 *
	 * @param array<mixed> $attributes Attribute (inkl. Standardwerte).
	 */
	public function render( array $attributes ): string {
		$target = self::target( $attributes['date'] ?? null, \wp_timezone() );
		if ( null === $target ) {
			return '';
		}
		$units     = self::units( $attributes );
		$remaining = \max( 0, $target - \time() );
		$expired   = 0 === $remaining;
		$expiry    = self::expiry( $attributes['expiry'] ?? null );
		if ( $expired && 'hide' === $expiry ) {
			return '';
		}

		$id    = Sanitizer::unique_id( $attributes['uniqueId'] ?? null );
		$extra = array( 'class' => 'cf65-block cf65-countdown' . ( null !== $id ? ' cf65-' . $id : '' ) );
		$extra = \array_merge( $extra, self::anchor( $attributes['anchor'] ?? null ) );

		self::register_state();
		$html = '<div ' . \get_block_wrapper_attributes( $extra )
			. ' data-wp-interactive="' . self::STORE . '" '
			. \wp_interactivity_data_wp_context(
				array(
					'target'    => $target * 1000,
					'remaining' => $remaining,
					'units'     => $units,
					'expired'   => $expired,
				)
			)
			. ' data-wp-init="callbacks.start"'
			. ' data-wp-class--is-expired="context.expired"'
			. ( 'hide' === $expiry ? ' data-wp-bind--hidden="context.expired"' : '' )
			. '>';

		$html .= '<p class="cf65-sr-only">' . \esc_html(
			\sprintf(
				/* translators: %s: Datum und Uhrzeit des Ablaufs. */
				\__( 'Countdown bis %s', 'cf65-blocks' ),
				\wp_date( \get_option( 'date_format' ) . ' ' . \get_option( 'time_format' ), $target )
			)
		) . '</p>';

		$html  .= '<div class="cf65-countdown__units" role="timer"'
			. ( 'text' === $expiry ? ' data-wp-bind--hidden="context.expired"' . ( $expired ? ' hidden' : '' ) : '' )
			. '>';
		$parts  = self::split( $remaining, $units );
		$labels = false !== ( $attributes['showLabels'] ?? true );
		foreach ( $parts as $unit => $number ) {
			$html .= '<div class="cf65-countdown__unit" ' . \wp_interactivity_data_wp_context( array( 'unit' => $unit ) ) . '>'
				. '<span class="cf65-countdown__number" data-wp-text="state.number">' . \esc_html( self::pad( $unit, $number ) ) . '</span>'
				. ( $labels ? '<span class="cf65-countdown__label" data-wp-text="state.label">' . \esc_html( self::label( $unit, $number ) ) . '</span>' : '' )
				. '</div>';
		}
		$html .= '</div>';

		if ( 'text' === $expiry ) {
			$html .= '<p class="cf65-countdown__expired" data-wp-bind--hidden="!context.expired"' . ( $expired ? '' : ' hidden' ) . '>'
				. \esc_html( self::expired_text( $attributes['expiredText'] ?? null ) )
				. '</p>';
		}

		return $html . '</div>';
	}

	/**
	 * HTML-Anker als `id` (dynamische Blöcke speichern ihn nicht im Markup).
	 *
	 * @param mixed $anchor Attribut `anchor`.
	 * @return array<string, string>
	 */
	private static function anchor( mixed $anchor ): array {
		if ( ! \is_string( $anchor ) || 1 !== \preg_match( '/^[A-Za-z][\w-]*$/', $anchor ) ) {
			return array();
		}
		return array( 'id' => $anchor );
	}
}
