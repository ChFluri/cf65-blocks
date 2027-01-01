<?php
/**
 * Laufzeit-Anreicherung für cf65/video-popup (UMSETZPLAN Kap. 2.2,
 * Schicht 1): Gespeichert ist ein Link auf das Video. Ist das Video
 * erkannt (YouTube, Vimeo oder Video aus der Mediathek), kommen beim
 * Rendern dazu:
 * - ein leerer `<dialog>` mit Schliessen-Button,
 * - Interactivity-Direktiven (Store `cf65/video-popup`,
 *   src/blocks/video-popup/view.js) mit der geprüften Player-Adresse.
 *
 * Der Player entsteht erst beim Klick (keine Verbindung zum Anbieter
 * vorher). YouTube läuft über youtube-nocookie.com, Vimeo mit `dnt=1`.
 * Unbekannte Adressen bleiben ein gewöhnlicher Link.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Blocks;

/**
 * `render_block`-Filter für das Video Popup.
 */
final class VideoPopupRenderer {

	public const BLOCK = 'cf65/video-popup';

	public const STORE = 'cf65/video-popup';

	private const MAX_LENGTH = 2048;

	private const MAX_LABEL = 100;

	private const YOUTUBE_HOSTS = array( 'youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com' );

	private const VIMEO_HOSTS = array( 'vimeo.com', 'www.vimeo.com' );

	/** Schliessen-Kreuz (dekorativ). */
	private const CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_filter( 'render_block', array( $this, 'render' ), 10, 3 );
	}

	/**
	 * Erkennt YouTube- und Vimeo-Adressen (Spiegel von
	 * src/blocks/video-popup/provider.js; gemeinsame Fälle:
	 * tests/fixtures/video/urls.json).
	 *
	 * @param mixed $url Adresse.
	 * @return array{provider: string, id: string, embed: string}|null
	 */
	public static function parse( mixed $url ): ?array {
		if ( ! \is_string( $url ) || '' === $url || \strlen( $url ) > self::MAX_LENGTH
			|| 1 === \preg_match( '/[\x00-\x20\x7f"\'<>\\\\`]/', $url )
			|| 1 !== \preg_match( '#^https?://([^/?\#]+)([^?\#]*)(?:\?([^\#]*))?(?:\#.*)?$#i', $url, $parts )
		) {
			return null;
		}
		$host  = \strtolower( $parts[1] );
		$path  = $parts[2];
		$query = $parts[3] ?? '';

		$id = null;
		if ( 'youtu.be' === $host ) {
			$id = 1 === \preg_match( '#^/([A-Za-z0-9_-]{11})/?$#', $path, $match ) ? $match[1] : null;
		} elseif ( \in_array( $host, self::YOUTUBE_HOSTS, true ) ) {
			if ( 1 === \preg_match( '#^/watch/?$#', $path ) ) {
				$value = self::param( $query, 'v' );
				$id    = null !== $value && 1 === \preg_match( '/^[A-Za-z0-9_-]{11}$/', $value ) ? $value : null;
			} elseif ( 1 === \preg_match( '#^/(?:embed|shorts|live)/([A-Za-z0-9_-]{11})/?$#', $path, $match ) ) {
				$id = $match[1];
			}
		}
		if ( null !== $id ) {
			$start = self::start_seconds( $query );
			return array(
				'provider' => 'youtube',
				'id'       => $id,
				'embed'    => 'https://www.youtube-nocookie.com/embed/' . $id . '?autoplay=1&rel=0' . ( $start > 0 ? '&start=' . $start : '' ),
			);
		}

		$match = array();
		$found = false;
		if ( \in_array( $host, self::VIMEO_HOSTS, true ) ) {
			$found = 1 === \preg_match( '#^/(?:channels/[A-Za-z0-9_-]+/|groups/[A-Za-z0-9_-]+/videos/)?([0-9]{1,12})(?:/([0-9a-f]{1,32}))?/?$#', $path, $match );
		} elseif ( 'player.vimeo.com' === $host ) {
			$found = 1 === \preg_match( '#^/video/([0-9]{1,12})/?$#', $path, $match );
		}
		if ( ! $found ) {
			return null;
		}
		$hash = isset( $match[2] ) && '' !== $match[2] ? $match[2] : null;
		if ( null === $hash ) {
			$value = self::param( $query, 'h' );
			$hash  = null !== $value && 1 === \preg_match( '/^[0-9a-f]{1,32}$/', $value ) ? $value : null;
		}
		return array(
			'provider' => 'vimeo',
			'id'       => $match[1],
			'embed'    => 'https://player.vimeo.com/video/' . $match[1] . '?autoplay=1&dnt=1' . ( null !== $hash ? '&h=' . $hash : '' ),
		);
	}

	/**
	 * Wert eines Query-Parameters (erstes Vorkommen, roh).
	 *
	 * @param string $query Query ohne `?`.
	 * @param string $name  Name.
	 */
	private static function param( string $query, string $name ): ?string {
		foreach ( \explode( '&', $query ) as $pair ) {
			$position = \strpos( $pair, '=' );
			if ( false !== $position && $position > 0 && \substr( $pair, 0, $position ) === $name ) {
				return \substr( $pair, $position + 1 );
			}
		}
		return null;
	}

	/**
	 * Startzeit in Sekunden aus `start` oder `t` (`90`, `1m30s`, `1h2m3s`).
	 *
	 * @param string $query Query ohne `?`.
	 */
	private static function start_seconds( string $query ): int {
		$value = self::param( $query, 'start' ) ?? self::param( $query, 't' ) ?? '';
		if ( 1 === \preg_match( '/^[0-9]{1,6}$/', $value ) ) {
			return (int) $value;
		}
		if ( '' === $value || 1 !== \preg_match( '/^(?:([0-9]{1,3})h)?(?:([0-9]{1,4})m)?(?:([0-9]{1,6})s)?$/', $value, $match ) ) {
			return 0;
		}
		return (int) ( $match[1] ?? 0 ) * 3600 + (int) ( $match[2] ?? 0 ) * 60 + (int) ( $match[3] ?? 0 );
	}

	/**
	 * Player für den Block: erkannte Adresse, sonst Video aus der Mediathek.
	 *
	 * @param array<mixed> $attributes Attribute.
	 * @return array{kind: string, src: string}|null
	 */
	public static function player( array $attributes ): ?array {
		$video = self::parse( $attributes['videoUrl'] ?? null );
		if ( null !== $video ) {
			return array(
				'kind' => 'iframe',
				'src'  => $video['embed'],
			);
		}
		$media = $attributes['mediaId'] ?? null;
		if ( ! \is_int( $media ) || $media <= 0 ) {
			$file = self::uploaded_video( $attributes['videoUrl'] ?? null );
			return null === $file ? null : array(
				'kind' => 'video',
				'src'  => $file,
			);
		}
		$mime = \get_post_mime_type( $media );
		$url  = \wp_get_attachment_url( $media );
		if ( ! \is_string( $mime ) || ! \str_starts_with( $mime, 'video/' ) || ! \is_string( $url ) || '' === $url ) {
			return null;
		}
		return array(
			'kind' => 'video',
			'src'  => $url,
		);
	}

	/**
	 * Videodatei aus dem Upload-Ordner dieser Website, auch ohne Nummer der
	 * Mediathek (z. B. aus Stackable umgewandelt). `http` und `https` gelten
	 * als gleich, damit ältere Adressen weiter funktionieren.
	 *
	 * @param mixed $url Adresse.
	 */
	public static function uploaded_video( mixed $url ): ?string {
		if ( ! \is_string( $url ) || \strlen( $url ) > self::MAX_LENGTH
			|| 1 !== \preg_match( '#^https?://[^\x00-\x20\x7f"\'<>\\\\`?\#]+\.(?:mp4|m4v|webm|ogv|mov)$#Di', $url )
			|| \str_contains( $url, '/..' )
		) {
			return null;
		}
		$base  = (string) ( \wp_get_upload_dir()['baseurl'] ?? '' );
		$plain = static fn ( string $value ): string => (string) \preg_replace( '#^https?:#i', '', $value );
		return '' !== $base && \str_starts_with( $plain( $url ), \rtrim( $plain( $base ), '/' ) . '/' )
			? \set_url_scheme( $url )
			: null;
	}

	/**
	 * Optionen des Browser-Players (nur Dateien; nur, was vom Standard abweicht).
	 *
	 * @param array<mixed> $attributes Attribute.
	 * @return array<string, true>
	 */
	public static function options( array $attributes ): array {
		return \array_filter(
			array(
				'loop'         => true === ( $attributes['videoLoop'] ?? false ),
				'noDownload'   => false === ( $attributes['videoDownload'] ?? true ),
				'noFullscreen' => false === ( $attributes['videoFullscreen'] ?? true ),
			)
		);
	}

	/**
	 * Beschriftung: Attribut als reiner Text, sonst Standard.
	 *
	 * @param mixed $value Attribut `label`.
	 */
	public static function label( mixed $value ): string {
		$text = \is_string( $value ) ? \trim( \wp_strip_all_tags( $value ) ) : '';
		return '' === $text ? \__( 'Video abspielen', 'cf65-blocks' ) : \mb_substr( $text, 0, self::MAX_LABEL );
	}

	/**
	 * Leeres Popup.
	 *
	 * @param string $label Beschriftung.
	 */
	public static function dialog( string $label ): string {
		return '<dialog class="cf65-video-popup__dialog" aria-label="' . \esc_attr( $label ) . '"'
			. ' data-wp-on--click="actions.backdrop" data-wp-on--close="actions.closed">'
			. '<button type="button" class="cf65-video-popup__close" aria-label="' . \esc_attr__( 'Schliessen', 'cf65-blocks' ) . '"'
			. ' data-wp-on--click="actions.close">' . self::CLOSE . '</button>'
			. '<div class="cf65-video-popup__frame"></div>'
			. '</dialog>';
	}

	/**
	 * `render_block`-Filter.
	 *
	 * @param string         $content  Gerendertes HTML.
	 * @param array<mixed>   $block    Geparster Block.
	 * @param \WP_Block|null $instance Blockinstanz (Attribute inkl. Standardwerte).
	 */
	public function render( string $content, array $block, ?\WP_Block $instance = null ): string {
		if ( self::BLOCK !== ( $block['blockName'] ?? null ) || \str_contains( $content, 'cf65-video-popup__dialog' ) ) {
			return $content;
		}
		$attributes = null !== $instance ? $instance->attributes : ( \is_array( $block['attrs'] ?? null ) ? $block['attrs'] : array() );
		$player     = self::player( $attributes );
		if ( null === $player ) {
			return $content;
		}
		$label = self::label( $attributes['label'] ?? null );

		$tags = new \WP_HTML_Tag_Processor( $content );
		if ( ! $tags->next_tag() ) {
			return $content;
		}
		$tags->set_attribute( 'data-wp-interactive', self::STORE );
		$tags->set_attribute(
			'data-wp-context',
			(string) \wp_json_encode(
				array(
					'src'   => $player['src'],
					'kind'  => $player['kind'],
					'title' => $label,
				) + ( 'video' === $player['kind'] ? self::options( $attributes ) : array() ),
				JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES
			)
		);
		if ( ! $tags->next_tag( array( 'class_name' => 'cf65-video-popup__link' ) ) ) {
			return $content;
		}
		$tags->set_attribute( 'aria-haspopup', 'dialog' );
		$tags->set_attribute( 'data-wp-on--click', 'actions.open' );

		$html     = $tags->get_updated_html();
		$position = \strrpos( $html, '</div>' );
		return false === $position ? $html : \substr_replace( $html, self::dialog( $label ), $position, 0 );
	}
}
