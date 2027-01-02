<?php
/**
 * CSS-Generator für cf65-Blöcke (Frontend).
 *
 * Quelle der Wahrheit für die Ausgabe; src/styles/generator.js ist der
 * JS-Port für den Editor. Beide müssen byte-identisches CSS erzeugen
 * (tests/fixtures/css/cases.json).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Styles;

use Cf65\Blocks\Security\Sanitizer;

/**
 * Erzeugt gescoptes CSS aus Block-Attributen und der Style-Map aus block.json.
 */
final class CssGenerator {

	/**
	 * Version der Ausgabe. Erhöhen, wenn sich das erzeugte CSS für gleiche
	 * Eingaben ändert (macht den CSS-Cache ungültig).
	 */
	public const VERSION = 16;

	/**
	 * Geräte in Ausgabereihenfolge (Desktop-first) mit Media Query.
	 */
	public const DEVICES = array(
		'desktop' => null,
		'tablet'  => '(max-width:1024px)',
		'mobile'  => '(max-width:767px)',
	);

	/**
	 * Blöcke, die für ihren Inhalt als „umgebende Box“ gelten (`styleHoverParent`,
	 * auch in src/blocks/image/style.scss).
	 */
	private const HOVER_BOXES = '.cf65-column,.cf65-card,.cf65-icon-box,.cf65-image-box,.cf65-number-box,.cf65-pricing-box,.cf65-team-member,.cf65-testimonial,.cf65-call-to-action,.cf65-feature,.cf65-hero,.cf65-carousel-slide,.cf65-timeline-item,.cf65-posts__item';

	private const STATES          = array( 'normal', 'hover' );
	private const PROPERTY        = '/^(?:[a-z-]+|--[a-z0-9-]+)$/D';
	private const SELECTOR_SUFFIX = '/^(?: [a-z0-9_-]+| (?:> )?\.[a-z0-9_-]+| > :where\(:not\([.,a-z0-9_-]+\)\)| > :nth-last-child\(1 of :not\([.,a-z0-9_-]+\)\))*$/D';

	/**
	 * Erzeugt CSS für eine Blockinstanz.
	 *
	 * @param mixed        $unique_id  Block-ID (Klasse `cf65-<id>`).
	 * @param array<mixed> $map        Style-Map aus `supports.cf65.styles`.
	 * @param array<mixed> $attributes Block-Attribute (unvertrauenswürdig).
	 * @return string CSS oder leerer String.
	 */
	public function generate( mixed $unique_id, array $map, array $attributes ): string {
		$id = Sanitizer::unique_id( $unique_id );
		if ( null === $id || ( array() !== $attributes && \array_is_list( $attributes ) ) ) {
			return '';
		}

		/** @var array<string, array<string, array<string, list<string>>>> $buckets */
		$buckets = array();
		foreach ( \array_keys( self::DEVICES ) as $device ) {
			$buckets[ $device ] = array(
				'normal' => array(),
				'hover'  => array(),
			);
		}

		// Hover der nächsten umgebenden Box: Alle Boxen darum herum sind dann
		// ebenfalls unter der Maus.
		$by_box = true === ( $attributes['styleHoverParent'] ?? null );
		$scopes = array(
			'normal' => '.cf65-' . $id,
			'hover'  => $by_box
				? ':is(' . self::HOVER_BOXES . ') .cf65-' . $id . ':not(:where(:is(' . self::HOVER_BOXES . '):not(:hover) *))'
				: '.cf65-' . $id,
		);

		foreach ( $map as $entry ) {
			if ( ! \is_array( $entry ) || \array_is_list( $entry ) ) {
				continue;
			}
			$attr     = $entry['attr'] ?? null;
			$property = $entry['property'] ?? null;
			$selector = $entry['selector'] ?? '';
			if ( ! \is_string( $attr ) || ! \is_string( $property ) || 1 !== \preg_match( self::PROPERTY, $property ) ) {
				continue;
			}
			if ( ! \is_string( $selector ) || 1 !== \preg_match( self::SELECTOR_SUFFIX, $selector ) ) {
				continue;
			}
			$state  = ( $entry['state'] ?? null ) === 'hover' ? 'hover' : 'normal';
			$target = $selector;
			if ( 'hover' === $state && ! $by_box ) {
				$target = ( ( $entry['hoverScope'] ?? null ) === 'selector' && '' !== $selector )
					? $selector . ':hover'
					: ':hover' . $selector;
			}
			// `boost`: Klasse dreifach (Spezifität 0,3,0) – z. B. gegen die
			// Abstandsregeln der WordPress-Layouts (`… > :first-child`).
			if ( true === ( $entry['boost'] ?? null ) ) {
				$target = '.cf65-' . $id . '.cf65-' . $id . $target;
			}
			$device_var = true === ( $entry['deviceVar'] ?? null ) && \str_starts_with( $property, '--' );
			$responsive = ! empty( $entry['responsive'] );
			// Feste Deklarationen, die der Wert voraussetzt, z. B. `display:flex`.
			/** @var array<string, string> $with */
			$with      = \is_array( $entry['with'] ?? null ) ? $entry['with'] : array();
			$template  = \is_string( $entry['template'] ?? null ) ? $entry['template'] : null;
			$important = true === ( $entry['important'] ?? null ) ? '!important' : '';
			$raw       = \array_key_exists( $attr, $attributes ) ? $attributes[ $attr ] : null;

			foreach ( \array_keys( self::DEVICES ) as $device ) {
				if ( $responsive ) {
					$value = self::is_object_like( $raw ) && \array_key_exists( $device, $raw ) ? $raw[ $device ] : null;
				} else {
					$value = 'desktop' === $device ? $raw : null;
				}

				$clean = $this->sanitize_value( $entry, $value );
				if ( null === $clean ) {
					continue;
				}
				$name = ( $device_var && 'desktop' !== $device ) ? $property . '-' . $device : $property;

				foreach ( $with as $fixed_name => $fixed ) {
					$declaration = $fixed_name . ':' . $fixed;
					if ( ! \in_array( $declaration, $buckets['desktop']['normal'][ $selector ] ?? array(), true ) ) {
						$buckets['desktop']['normal'][ $selector ][] = $declaration;
					}
				}
				if ( null !== $template ) {
					$clean = \str_replace( '%s', '0' === $clean ? '0px' : $clean, $template );
				}
				$buckets[ $device ][ $state ][ $target ][] = $name . ':' . $clean . $important;
			}
		}

		$css = '';
		foreach ( self::DEVICES as $device => $media ) {
			$rules = '';
			foreach ( self::STATES as $state ) {
				foreach ( $buckets[ $device ][ $state ] as $target => $declarations ) {
					$rules .= $scopes[ $state ] . $target . '{' . \implode( ';', $declarations ) . '}';
				}
			}
			if ( '' !== $rules ) {
				$css .= null === $media ? $rules : '@media ' . $media . '{' . $rules . '}';
			}
		}
		return $css;
	}

	/**
	 * Bereinigt einen Wert nach dem Typ des Map-Eintrags.
	 *
	 * @param array<mixed> $entry Map-Eintrag.
	 * @param mixed        $value Rohwert.
	 */
	private function sanitize_value( array $entry, mixed $value ): ?string {
		return match ( $entry['type'] ?? null ) {
			'color'  => Sanitizer::color( $value ),
			'length' => Sanitizer::length( $value ),
			'angle'  => Sanitizer::angle( $value ),
			'shadow' => Sanitizer::shadow( $value ),
			'filter' => Sanitizer::filter( $value ),
			'font'   => Sanitizer::font( $value ),
			'number' => Sanitizer::number( $value ),
			'enum'   => Sanitizer::enum( $value, \is_array( $entry['values'] ?? null ) ? $entry['values'] : array() ),
			'image'  => Sanitizer::css_image( $value ),
			default  => null,
		};
	}

	/**
	 * JSON-Objekt (assoziatives Array); leere Arrays zählen als Objekt.
	 *
	 * @param mixed $value Wert.
	 * @phpstan-assert-if-true array<mixed> $value
	 */
	private static function is_object_like( mixed $value ): bool {
		return \is_array( $value ) && ( array() === $value || ! \array_is_list( $value ) );
	}
}
