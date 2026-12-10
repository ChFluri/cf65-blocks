<?php
/**
 * Laufzeit-Anreicherung für cf65/map (UMSETZPLAN Kap. 2.2, Schicht 1):
 * Gespeichert ist ein Platzhalter mit Adresse und Link auf
 * openstreetmap.org. Beim Rendern kommen dazu:
 * - der Knopf „Karte laden“ mit Hinweis zur Datenübertragung,
 * - die (verborgene) Kartenfläche,
 * - Interactivity-Direktiven (Store `cf65/map`, src/blocks/map/view.js)
 *   mit den geprüften Koordinaten und den Adressen des mitgelieferten
 *   Leaflet (assets/vendor/leaflet).
 *
 * Bis zum Klick gibt es keine Verbindung zu OpenStreetMap.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Blocks;

/**
 * `render_block`-Filter für die Karte.
 */
final class MapRenderer {

	public const BLOCK = 'cf65/map';

	public const STORE = 'cf65/map';

	private const MAX_TEXT = 300;

	/**
	 * Standard-Linktext im gespeicherten Markup (src/blocks/map/save.js).
	 */
	public const DEFAULT_LINK_TEXT = 'Auf OpenStreetMap öffnen';

	/**
	 * Konstruktor.
	 *
	 * @param string $plugin_file Absoluter Pfad der Plugin-Hauptdatei (für plugins_url).
	 */
	public function __construct( private readonly string $plugin_file ) {}

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_filter( 'render_block', array( $this, 'render' ), 10, 3 );
	}

	/**
	 * Geprüfte Position (Spiegel von src/blocks/map/coordinates.js).
	 *
	 * @param array<mixed> $attributes Attribute.
	 * @return array{lat: float, lng: float, zoom: int}|null
	 */
	public static function position( array $attributes ): ?array {
		$lat  = $attributes['lat'] ?? null;
		$lng  = $attributes['lng'] ?? null;
		$zoom = $attributes['zoom'] ?? null;
		if ( ! ( \is_int( $lat ) || \is_float( $lat ) ) || ! ( \is_int( $lng ) || \is_float( $lng ) )
			|| ! \is_finite( (float) $lat ) || ! \is_finite( (float) $lng )
			|| \abs( (float) $lat ) > 90 || \abs( (float) $lng ) > 180
		) {
			return null;
		}
		return array(
			'lat'  => \round( (float) $lat, 6 ),
			'lng'  => \round( (float) $lng, 6 ),
			'zoom' => \is_int( $zoom ) && $zoom >= 1 && $zoom <= 19 ? $zoom : 15,
		);
	}

	/**
	 * Adresse als reiner Text (Zeilenumbrüche bleiben).
	 *
	 * @param mixed $value Attribut `address`.
	 */
	public static function text( mixed $value ): string {
		$text = \is_string( $value ) ? \trim( \wp_strip_all_tags( $value ) ) : '';
		return \mb_substr( $text, 0, self::MAX_TEXT );
	}

	/**
	 * Knopf, Hinweis und Kartenfläche.
	 *
	 * @param string $text Adresse ('' wenn keine).
	 * @return array{button: string, canvas: string}
	 */
	public static function parts( string $text ): array {
		$label = \__( 'Karte', 'cf65-blocks' );
		if ( '' !== $text ) {
			/* translators: %s: Adresse. */
			$label = \sprintf( \__( 'Karte: %s', 'cf65-blocks' ), (string) \preg_replace( '/\s+/u', ' ', $text ) );
		}
		$button = '<button type="button" class="cf65-map__load"'
			. ' data-wp-on--click="actions.load"'
			. ' data-wp-bind--aria-busy="context.loading">'
			. \esc_html__( 'Karte laden', 'cf65-blocks' )
			. '</button>'
			. '<p class="cf65-map__note">'
			. \esc_html__( 'Beim Laden werden Daten an OpenStreetMap übertragen.', 'cf65-blocks' )
			. '</p>'
			. '<p class="cf65-map__error" role="alert" hidden data-wp-bind--hidden="!context.failed">'
			. \esc_html__( 'Die Karte konnte nicht geladen werden.', 'cf65-blocks' )
			. '</p>';
		$canvas = '<div class="cf65-map__canvas" role="region" tabindex="0"'
			. ' aria-label="' . \esc_attr( $label ) . '" hidden></div>';
		return array(
			'button' => $button,
			'canvas' => $canvas,
		);
	}

	/**
	 * `render_block`-Filter.
	 *
	 * @param string         $content  Gerendertes HTML.
	 * @param array<mixed>   $block    Geparster Block.
	 * @param \WP_Block|null $instance Blockinstanz (Attribute inkl. Standardwerte).
	 */
	public function render( string $content, array $block, ?\WP_Block $instance = null ): string {
		if ( self::BLOCK !== ( $block['blockName'] ?? null ) || \str_contains( $content, 'cf65-map__canvas' ) ) {
			return $content;
		}
		$attributes = null !== $instance ? $instance->attributes : ( \is_array( $block['attrs'] ?? null ) ? $block['attrs'] : array() );
		$position   = self::position( $attributes );
		if ( null === $position ) {
			return $content;
		}
		$text  = self::text( $attributes['address'] ?? null );
		$parts = self::parts( $text );

		$tags = new \WP_HTML_Tag_Processor( $content );
		if ( ! $tags->next_tag() ) {
			return $content;
		}
		// Adressen von Leaflet nur über die Konfiguration des Stores: Den
		// Kontext kann jeder, der Inhalte schreibt, mit eigenem Markup fälschen
		// (kses lässt data-wp-* durch), die Konfiguration setzt nur der Server.
		\wp_interactivity_config(
			self::STORE,
			array(
				'script' => \plugins_url( 'assets/vendor/leaflet/leaflet.js', $this->plugin_file ),
				'style'  => \plugins_url( 'assets/vendor/leaflet/leaflet.css', $this->plugin_file ),
			)
		);
		$tags->set_attribute( 'data-wp-interactive', self::STORE );
		$tags->set_attribute(
			'data-wp-context',
			(string) \wp_json_encode(
				array(
					'lat'        => $position['lat'],
					'lng'        => $position['lng'],
					'zoom'       => $position['zoom'],
					'scrollZoom' => true === ( $attributes['scrollZoom'] ?? false ),
					'text'       => $text,
					'loaded'     => false,
					'loading'    => false,
					'failed'     => false,
				),
				JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
			)
		);
		if ( ! $tags->next_tag( array( 'class_name' => 'cf65-map__placeholder' ) ) ) {
			return $content;
		}
		$tags->set_attribute( 'data-wp-bind--hidden', 'context.loaded' );

		$html = $tags->get_updated_html();
		// Knopf vor den Link, Kartenfläche ans Ende des Wrappers.
		$link = \strpos( $html, '<a class="cf65-map__link"' );
		if ( false !== $link ) {
			$html = \substr_replace( $html, $parts['button'], $link, 0 );
		}
		$html = self::translate_link( $html, $attributes );
		$end  = \strrpos( $html, '</div>' );
		return false === $end ? $html : \substr_replace( $html, $parts['canvas'], $end, 0 );
	}

	/**
	 * Der Standard-Linktext (auch Standardwert in block.json) steht
	 * sprachunabhängig im gespeicherten Markup; ohne eigenen Linktext wird er
	 * bei der Ausgabe übersetzt.
	 *
	 * @param string       $html       Markup des Blocks.
	 * @param array<mixed> $attributes Attribute.
	 */
	public static function translate_link( string $html, array $attributes ): string {
		$custom = \is_string( $attributes['linkText'] ?? null ) ? \trim( $attributes['linkText'] ) : '';
		if ( '' !== $custom && self::DEFAULT_LINK_TEXT !== $custom ) {
			return $html;
		}
		return \str_replace(
			'>' . self::DEFAULT_LINK_TEXT . '</a>',
			'>' . \esc_html__( 'Auf OpenStreetMap öffnen', 'cf65-blocks' ) . '</a>',
			$html
		);
	}
}
