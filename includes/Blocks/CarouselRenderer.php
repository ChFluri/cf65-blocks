<?php
/**
 * Laufzeit-Anreicherung für cf65/carousel (UMSETZPLAN Kap. 2.2, Schicht 1):
 * Gespeichert ist nur die Spur mit den Folien. Beim Rendern kommen dazu:
 * - am Wrapper `role="region"`, `aria-roledescription` und eine
 *   Bezeichnung (WAI-ARIA Authoring Practices, „Carousel“),
 * - an der Spur eine ID und `tabindex="0"` (mit Pfeiltasten scrollbar),
 * - an den Folien `role="group"`, `aria-roledescription` und „n von m“,
 * - Pfeile, Punkte und Pause samt Interactivity-Direktiven (Store
 *   `cf65/carousel`, src/blocks/carousel/view.js),
 * - Klassen für Überblenden und die Lage der Bedienung.
 *
 * Die Kindblöcke rendern vor dem Elternblock; Folien verschachtelter
 * Carousels haben ihre Rolle dann schon und werden übersprungen.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Blocks;

use Cf65\Blocks\Icons\IconLibrary;

/**
 * `render_block`-Filter für das Carousel.
 */
final class CarouselRenderer {

	public const BLOCK = 'cf65/carousel';

	public const STORE = 'cf65/carousel';

	/** Maximale Länge der Bezeichnung. */
	private const MAX_LABEL = 100;

	/** Zeit pro Folie in Sekunden, wenn nichts angegeben ist. */
	private const SPEED = 4.0;

	/** Pause und Start; welches Symbol gilt, sagt die Klasse `is-paused`. */
	private const TOGGLE = '<svg class="is-pause" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>'
		. '<svg class="is-play" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';

	/** Pfeil nach rechts (bei RTL per CSS gespiegelt). */
	public const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_filter( 'render_block', array( $this, 'render' ), 10, 3 );
	}

	/**
	 * Bezeichnung: Attribut als reiner Text, sonst „Carousel“.
	 *
	 * @param mixed $value Attribut `label`.
	 */
	public static function label( mixed $value ): string {
		$text = \is_string( $value ) ? \trim( \wp_strip_all_tags( $value ) ) : '';
		return '' === $text ? \__( 'Carousel', 'cf65-blocks' ) : \mb_substr( $text, 0, self::MAX_LABEL );
	}

	/**
	 * Klassen des Wrappers (Spiegel von src/blocks/carousel/runtime.js).
	 *
	 * @param array<mixed> $attributes Attribute.
	 * @return list<string>
	 */
	public static function classes( array $attributes ): array {
		$classes  = array();
		$position = $attributes['arrowPosition'] ?? null;
		if ( false !== ( $attributes['showArrows'] ?? true ) && \in_array( $position, array( 'top', 'sides', 'outside' ), true ) ) {
			$classes[] = 'has-arrows-' . $position;
		}
		if ( true === ( $attributes['controlsOverlay'] ?? false ) ) {
			$classes[] = 'has-controls-overlay';
		}
		if ( 'solid' === ( $attributes['dotStyle'] ?? null ) ) {
			$classes[] = 'has-dots-solid';
		}
		if ( true === ( $attributes['hideArrowsMobile'] ?? false ) ) {
			$classes[] = 'hide-arrows-mobile';
		}
		if ( true === ( $attributes['hideDotsMobile'] ?? false ) ) {
			$classes[] = 'hide-dots-mobile';
		}
		return $classes;
	}

	/**
	 * Folien nebeneinander auf dem Desktop; `null`, wenn es überall eine ist.
	 * Andere Geräte misst das Skript.
	 *
	 * @param array<mixed> $attributes Attribute.
	 */
	public static function visible( array $attributes ): ?int {
		$values = $attributes['slidesToShow'] ?? null;
		if ( 'fade' === ( $attributes['transition'] ?? null ) || ! \is_array( $values ) ) {
			return null;
		}
		$numbers = \array_map(
			static fn ( mixed $value ): int => \is_numeric( $value ) ? \max( 1, (int) \round( (float) $value ) ) : 1,
			$values
		);
		return array() === $numbers || 1 === \max( $numbers ) ? null : ( $numbers['desktop'] ?? 1 );
	}

	/**
	 * Zeit pro Folie in Millisekunden.
	 *
	 * @param mixed $value Attribut `autoplaySpeed` (Sekunden).
	 */
	public static function speed( mixed $value ): int {
		$seconds = \is_numeric( $value ) ? (float) $value : self::SPEED;
		return (int) \round( 1000 * \min( 60, \max( 1, $seconds ) ) );
	}

	/**
	 * Startzustand für das Skript (src/blocks/carousel/view.js).
	 *
	 * @param array<mixed> $attributes Attribute.
	 * @param int          $count      Anzahl Folien.
	 * @return array<string, bool|int>
	 */
	public static function context( array $attributes, int $count ): array {
		$context  = array(
			'current' => 0,
			'count'   => $count,
			'last'    => \max( 0, $count - ( self::visible( $attributes ) ?? 1 ) ),
		);
		$autoplay = true === ( $attributes['autoplay'] ?? false );
		if ( 'fade' === ( $attributes['transition'] ?? null ) ) {
			$context['fade'] = true;
		}
		if ( true === ( $attributes['dragScroll'] ?? false ) ) {
			$context['drag'] = true;
		}
		if ( $autoplay || true === ( $attributes['loop'] ?? false ) ) {
			$context['loop'] = true;
		}
		if ( $autoplay ) {
			$context['playing'] = true;
			$context['hold']    = false;
			$context['speed']   = self::speed( $attributes['autoplaySpeed'] ?? null );
		}
		return $context;
	}

	/**
	 * Pfeile, Punkte und Pause. Die Pause gehört zum automatischen Wechsel
	 * und lässt sich nicht abschalten (WCAG 2.2.2).
	 *
	 * @param string               $track   ID der Spur.
	 * @param int                  $count   Anzahl Folien.
	 * @param bool                 $arrows  Pfeile zeigen.
	 * @param bool                 $dots    Punkte zeigen.
	 * @param array<string, mixed> $context Startzustand ({@see self::context()}).
	 * @param string               $icon    SVG des Pfeils nach rechts.
	 */
	public static function controls( string $track, int $count, bool $arrows, bool $dots, array $context = array(), string $icon = self::ARROW ): string {
		$autoplay = isset( $context['playing'] );
		if ( $count < 2 || ( ! $arrows && ! $dots && ! $autoplay ) ) {
			return '';
		}
		$loop  = isset( $context['loop'] );
		$last  = \is_int( $context['last'] ?? null ) ? $context['last'] : $count - 1;
		$arrow = static fn ( string $direction, string $label, string $action, string $disabled, bool $initial ): string =>
			'<button type="button" class="cf65-carousel__arrow is-' . $direction . '"'
			. ' aria-controls="' . \esc_attr( $track ) . '"'
			. ' aria-label="' . \esc_attr( $label ) . '"'
			. ' aria-disabled="' . ( $initial && ! $loop ? 'true' : 'false' ) . '"'
			. ' data-wp-bind--aria-disabled="' . $disabled . '"'
			. ' data-wp-on--click="' . $action . '">'
			. $icon
			. '</button>';

		$html = '<div class="cf65-carousel__controls">';
		if ( $arrows ) {
			$html .= $arrow( 'prev', \__( 'Vorherige Folie', 'cf65-blocks' ), 'actions.prev', 'state.isFirst', true );
		}
		if ( $dots || $autoplay ) {
			$html .= '<div class="cf65-carousel__dots">';
			if ( $autoplay ) {
				$html .= '<button type="button" class="cf65-carousel__toggle"'
					. ' aria-controls="' . \esc_attr( $track ) . '"'
					. ' aria-label="' . \esc_attr( self::pause_label() ) . '"'
					. ' data-wp-bind--aria-label="state.toggleLabel"'
					. ' data-wp-class--is-paused="state.isPaused"'
					. ' data-wp-on--click="actions.toggle">'
					. self::TOGGLE
					. '</button>';
			}
			for ( $index = 0; $dots && $index < $count; ++$index ) {
				$html .= '<button type="button" class="cf65-carousel__dot"'
					. ' aria-controls="' . \esc_attr( $track ) . '"'
					. ' aria-label="' . \esc_attr(
						/* translators: %d: Nummer der Folie. */
						\sprintf( \__( 'Folie %d', 'cf65-blocks' ), $index + 1 )
					) . '"'
					. ' aria-current="' . ( 0 === $index ? 'true' : 'false' ) . '"'
					. ( $index > $last ? ' hidden' : '' )
					. ' ' . \wp_interactivity_data_wp_context( array( 'index' => $index ) )
					. ' data-wp-bind--aria-current="state.isCurrent"'
					. ' data-wp-bind--hidden="state.isBeyond"'
					. ' data-wp-on--click="actions.goTo"></button>';
			}
			$html .= '</div>';
		}
		if ( $arrows ) {
			$html .= $arrow( 'next', \__( 'Nächste Folie', 'cf65-blocks' ), 'actions.next', 'state.isLast', false );
		}
		return $html . '</div>';
	}

	/**
	 * Beschriftung der Pause, solange die Folien von selbst wechseln.
	 */
	private static function pause_label(): string {
		return \__( 'Automatischen Wechsel anhalten', 'cf65-blocks' );
	}

	/**
	 * `render_block`-Filter.
	 *
	 * @param string         $content  Gerendertes HTML.
	 * @param array<mixed>   $block    Geparster Block.
	 * @param \WP_Block|null $instance Blockinstanz (Attribute inkl. Standardwerte).
	 */
	public function render( string $content, array $block, ?\WP_Block $instance = null ): string {
		if ( self::BLOCK !== ( $block['blockName'] ?? null ) || \str_contains( $content, 'cf65-carousel__controls' ) ) {
			return $content;
		}
		$attributes = null !== $instance ? $instance->attributes : ( \is_array( $block['attrs'] ?? null ) ? $block['attrs'] : array() );

		// Durchgang 1: Folien zählen.
		$tags  = new \WP_HTML_Tag_Processor( $content );
		$count = 0;
		if ( ! $tags->next_tag() ) {
			return $content;
		}
		while ( $tags->next_tag( array( 'class_name' => 'cf65-carousel-slide' ) ) ) {
			if ( null === $tags->get_attribute( 'role' ) ) {
				++$count;
			}
		}

		$context  = self::context( $attributes, $count );
		$fade     = isset( $context['fade'] );
		$autoplay = isset( $context['playing'] );
		$measure  = null !== self::visible( $attributes );

		// Durchgang 2: Attribute setzen.
		$tags = new \WP_HTML_Tag_Processor( $content );
		$tags->next_tag();
		$tags->set_attribute( 'role', 'region' );
		$tags->set_attribute( 'aria-roledescription', \__( 'Carousel', 'cf65-blocks' ) );
		$tags->set_attribute( 'aria-label', self::label( $attributes['label'] ?? null ) );
		$tags->set_attribute( 'data-wp-interactive', self::STORE );
		$tags->set_attribute( 'data-wp-context', (string) \wp_json_encode( $context, JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_HEX_AMP ) );
		foreach ( self::classes( $attributes ) as $class_name ) {
			$tags->add_class( $class_name );
		}
		if ( $fade ) {
			$tags->add_class( 'is-fade' );
		}
		if ( $measure ) {
			$tags->set_attribute( 'data-wp-class--is-static', 'state.isStatic' );
			$tags->set_attribute( 'data-wp-init--measure', 'callbacks.measure' );
			$tags->set_attribute( 'data-wp-on-async-window--resize', 'callbacks.measure' );
		}
		if ( $autoplay ) {
			$tags->set_attribute( 'data-wp-init', 'callbacks.init' );
			$tags->set_attribute( 'data-wp-watch', 'callbacks.autoplay' );
			foreach ( array( 'pointerenter', 'pointerleave', 'focusin', 'focusout' ) as $event ) {
				$tags->set_attribute( 'data-wp-on--' . $event, 'actions.hold' );
			}
		}
		if ( ! $tags->next_tag( array( 'class_name' => 'cf65-carousel__track' ) ) ) {
			return $content;
		}
		$track = $tags->get_attribute( 'id' );
		$track = \is_string( $track ) && '' !== $track ? $track : \wp_unique_id( 'cf65-carousel-' );
		$tags->set_attribute( 'id', $track );
		$tags->set_attribute( 'tabindex', '0' );
		$tags->set_attribute( 'aria-live', $autoplay ? 'off' : 'polite' );
		if ( $autoplay ) {
			$tags->set_attribute( 'data-wp-bind--aria-live', 'state.live' );
		}
		if ( $fade ) {
			$tags->set_attribute( 'data-wp-watch', 'callbacks.reveal' );
			$tags->set_attribute( 'data-wp-on--keydown', 'actions.key' );
			$tags->set_attribute( 'data-wp-on--pointerdown', 'actions.swipe' );
		} else {
			$tags->set_attribute( 'data-wp-on-async--scroll', 'callbacks.sync' );
		}
		if ( isset( $context['drag'] ) ) {
			$tags->add_class( 'is-draggable' );
			$tags->set_attribute( 'data-wp-on--dragstart', 'actions.noDrag' );
			if ( ! $fade ) {
				$tags->set_attribute( 'data-wp-on--pointerdown', 'actions.grab' );
			}
		}

		$index = 0;
		while ( $index < $count && $tags->next_tag( array( 'class_name' => 'cf65-carousel-slide' ) ) ) {
			if ( null !== $tags->get_attribute( 'role' ) ) {
				continue;
			}
			++$index;
			$tags->set_attribute( 'role', 'group' );
			if ( $fade && 1 === $index ) {
				$tags->add_class( 'is-current' );
			}
			$tags->set_attribute( 'aria-roledescription', \__( 'Folie', 'cf65-blocks' ) );
			$tags->set_attribute(
				'aria-label',
				/* translators: 1: Nummer der Folie, 2: Anzahl Folien. */
				\sprintf( \__( '%1$d von %2$d', 'cf65-blocks' ), $index, $count )
			);
		}

		$arrows   = false !== ( $attributes['showArrows'] ?? true );
		$dots     = false !== ( $attributes['showDots'] ?? true );
		$icon     = IconLibrary::svg( $attributes['arrowIcon'] ?? null );
		$controls = self::controls( $track, $count, $arrows, $dots, $context, '' === $icon ? self::ARROW : $icon );
		self::register_state();
		$html = $tags->get_updated_html();
		if ( '' === $controls ) {
			return $html;
		}
		$position = \strrpos( $html, '</div>' );
		return false === $position ? $html : \substr_replace( $html, $controls, $position, 0 );
	}

	/**
	 * Abgeleiteter Zustand für das serverseitige Rendern der Direktiven
	 * (Spiegel der Getter in view.js).
	 */
	private static function register_state(): void {
		static $done = false;
		if ( $done ) {
			return;
		}
		$done    = true;
		$context = static fn (): array => (array) \wp_interactivity_get_context( self::STORE );
		\wp_interactivity_state(
			self::STORE,
			array(
				'isCurrent'   => static function () use ( $context ): bool {
					$data = $context();
					return isset( $data['current'], $data['index'] ) && $data['current'] === $data['index'];
				},
				'isFirst'     => static function () use ( $context ): bool {
					$data = $context();
					return ! isset( $data['loop'] ) && (int) ( $data['current'] ?? 0 ) <= 0;
				},
				'isLast'      => static function () use ( $context ): bool {
					$data = $context();
					return ! isset( $data['loop'] ) && (int) ( $data['current'] ?? 0 ) >= (int) ( $data['last'] ?? 0 );
				},
				'isStatic'    => static fn (): bool => (int) ( $context()['last'] ?? 0 ) < 1,
				'isBeyond'    => static function () use ( $context ): bool {
					$data = $context();
					return (int) ( $data['index'] ?? 0 ) > (int) ( $data['last'] ?? 0 );
				},
				'isPaused'    => static fn (): bool => true !== ( $context()['playing'] ?? false ),
				'live'        => static fn (): string => true === ( $context()['playing'] ?? false ) ? 'off' : 'polite',
				'pauseLabel'  => self::pause_label(),
				'playLabel'   => \__( 'Automatischen Wechsel starten', 'cf65-blocks' ),
				'toggleLabel' => self::pause_label(),
			)
		);
	}
}
