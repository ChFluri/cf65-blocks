<?php
/**
 * Laufzeit-Anreicherung für cf65/image. Gespeichert ist nur
 * `<figure><img></figure>`; beim Rendern kommen dazu:
 * - ein `<span class="cf65-image__frame">` um das Bild, wenn eine
 *   Einstellung aus `supports.cf65.frame` gesetzt ist (Zuschnitt, Zoom,
 *   Farbschicht usw.; der Editor zeigt denselben Rahmen),
 * - mit `lightbox` und ohne eigenen Link: Link auf die grosse Bilddatei und
 *   ein leerer `<dialog>` (Store `cf65/image`, src/blocks/image/view.js).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Blocks;

/**
 * `render_block`-Filter für das Bild.
 */
final class ImageRenderer {

	public const BLOCK = 'cf65/image';

	private const MODULE = 'cf65-image-view-script-module';

	/** `<img>`; Attributwerte dürfen `>` enthalten. */
	private const IMAGE = '/<img\b(?:[^>"\']|"[^"]*"|\'[^\']*\')*>/i';

	/** Schliessen-Kreuz (dekorativ). */
	private const CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_filter( 'render_block', array( $this, 'render' ), 10, 3 );
		\add_filter( 'block_type_metadata_settings', array( $this, 'detach_module' ), 10, 2 );
	}

	/**
	 * WordPress lädt `viewScriptModule` für jedes Bild; hier nur mit
	 * Lightbox (siehe render()). Registriert bleibt das Modul.
	 *
	 * @param array<string, mixed> $settings Einstellungen des Blocktyps.
	 * @param array<string, mixed> $metadata block.json.
	 * @return array<string, mixed>
	 */
	public function detach_module( array $settings, array $metadata ): array {
		if ( self::BLOCK === ( $metadata['name'] ?? null ) ) {
			$settings['view_script_module_ids'] = array();
		}
		return $settings;
	}

	/**
	 * Braucht das Bild den Rahmen? Spiegel von needsFrame() in
	 * src/blocks/image/frame.js.
	 *
	 * @param array<mixed> $attributes Attribute.
	 * @param mixed        $names      `supports.cf65.frame`.
	 */
	public static function needs_frame( array $attributes, mixed $names ): bool {
		if ( ! \is_array( $names ) ) {
			return false;
		}
		foreach ( $names as $name ) {
			if ( ! \in_array( $attributes[ $name ] ?? null, array( null, '', array() ), true ) ) {
				return true;
			}
		}
		return false;
	}

	/**
	 * Setzt den Rahmen um das Bild.
	 *
	 * @param string $content Gerendertes HTML.
	 */
	public static function add_frame( string $content ): string {
		return (string) \preg_replace( self::IMAGE, '<span class="cf65-image__frame">$0</span>', $content, 1 );
	}

	/**
	 * Setzt den Link auf die grosse Bilddatei und den leeren Dialog.
	 *
	 * @param string $content Gerendertes HTML, mit oder ohne Rahmen.
	 * @param string $url     Bilddatei.
	 * @param string $alt     Alternativtext.
	 */
	public static function add_lightbox( string $content, string $url, string $alt ): string {
		$name  = \__( 'Bild vergrössern', 'cf65-blocks' ) . ( '' === $alt ? '' : ': ' . $alt );
		$open  = '<a class="cf65-image__link cf65-image__open" href="' . \esc_url( $url ) . '" aria-haspopup="dialog"'
			. ' aria-label="' . \esc_attr( $name ) . '" data-wp-on--click="actions.open">';
		$image = \substr( self::IMAGE, 1, -2 );
		$count = 0;
		$html  = \preg_replace_callback(
			'/<span class="cf65-image__frame">' . $image . '<\/span>|' . $image . '/i',
			static fn ( array $part ): string => $open . $part[0] . '</a>',
			$content,
			1,
			$count
		);
		$end   = \is_string( $html ) ? \strrpos( $html, '</figure>' ) : false;
		if ( ! \is_string( $html ) || 0 === $count || false === $end ) {
			return $content;
		}
		$dialog = '<dialog class="cf65-lightbox" aria-label="' . \esc_attr( '' === $alt ? \__( 'Bild', 'cf65-blocks' ) : $alt ) . '"'
			. ' data-wp-on--click="actions.backdrop">'
			. '<button type="button" class="cf65-lightbox__close" aria-label="' . \esc_attr__( 'Schliessen', 'cf65-blocks' ) . '"'
			. ' data-wp-on--click="actions.close">' . self::CLOSE . '</button>'
			. '<div class="cf65-lightbox__frame"></div></dialog>';
		return \substr_replace( $html, $dialog, $end, 0 );
	}

	/**
	 * `render_block`-Filter (nach den dynamischen Werten).
	 *
	 * @param string         $content  Gerendertes HTML.
	 * @param array<mixed>   $block    Geparster Block.
	 * @param \WP_Block|null $instance Blockinstanz.
	 */
	public function render( string $content, array $block, ?\WP_Block $instance = null ): string {
		if ( self::BLOCK !== ( $block['blockName'] ?? null ) || null === $instance ) {
			return $content;
		}
		$attributes = \is_array( $block['attrs'] ?? null ) ? $block['attrs'] : array();
		$supports   = $instance->block_type->supports['cf65'] ?? null;
		if ( self::needs_frame( $attributes, \is_array( $supports ) ? $supports['frame'] ?? null : null )
			&& ! \str_contains( $content, 'cf65-image__frame' )
		) {
			$content = self::add_frame( $content );
		}
		if ( true !== ( $attributes['lightbox'] ?? null ) || \str_contains( $content, 'cf65-image__link' ) ) {
			return $content;
		}

		$tags = new \WP_HTML_Tag_Processor( $content );
		if ( ! $tags->next_tag( array( 'tag_name' => 'figure' ) ) ) {
			return $content;
		}
		$tags->set_attribute( 'data-wp-interactive', self::BLOCK );
		if ( ! $tags->next_tag( array( 'tag_name' => 'img' ) ) ) {
			return $content;
		}
		$url   = $tags->get_attribute( 'src' );
		$alt   = $tags->get_attribute( 'alt' );
		$class = $tags->get_attribute( 'class' );
		if ( \is_string( $class ) && 1 === \preg_match( '/(?:^|\s)wp-image-([0-9]+)(?:\s|$)/', $class, $match ) ) {
			$full = \wp_get_attachment_image_url( (int) $match[1], 'full' );
			$url  = \is_string( $full ) && '' !== $full ? $full : $url;
		}
		if ( ! \is_string( $url ) || '' === $url ) {
			return $content;
		}
		\wp_enqueue_script_module( self::MODULE );
		return self::add_lightbox( $tags->get_updated_html(), $url, \is_string( $alt ) ? \trim( $alt ) : '' );
	}
}
