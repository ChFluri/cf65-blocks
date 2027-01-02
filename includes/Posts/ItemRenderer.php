<?php
/**
 * Ein Eintrag des Posts-Blocks in einem festen Layout (Karte, Liste).
 *
 * Die Elemente (Bild, Titel, Datum, Autor, Begriffe, Kommentare, Auszug, Button)
 * erscheinen in der gewählten Reihenfolge. Datum, Autor, Begriffe
 * und Kommentare direkt hintereinander bilden eine Meta-Zeile. Das Bild ist dekorativ
 * und nicht fokussierbar (der Titel trägt den Link), der Button nennt für
 * Screenreader den Titel.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Posts;

/**
 * HTML eines Eintrags.
 */
final class ItemRenderer {

	public const ELEMENTS = array( 'image', 'title', 'date', 'author', 'terms', 'comments', 'excerpt', 'button' );

	public const DEFAULT_ELEMENTS = array( 'image', 'title', 'date', 'excerpt', 'button' );

	private const META = array( 'date', 'author', 'terms', 'comments' );

	private const IMAGE_SIZES = array( 'thumbnail', 'medium', 'medium_large', 'large', 'full' );

	/**
	 * Elemente in Reihenfolge (nur bekannte, ohne Doppelte).
	 *
	 * @param mixed $value Attribut `elements`.
	 * @return list<string>
	 */
	public static function elements( mixed $value ): array {
		if ( ! \is_array( $value ) ) {
			return self::DEFAULT_ELEMENTS;
		}
		$list = array();
		foreach ( $value as $element ) {
			if ( \is_string( $element ) && \in_array( $element, self::ELEMENTS, true ) && ! \in_array( $element, $list, true ) ) {
				$list[] = $element;
			}
		}
		return $list;
	}

	/**
	 * Elemente in Gruppen: einzelne Elemente oder eine Meta-Zeile.
	 *
	 * @param array $elements Elemente.
	 * @return list<list<string>>
	 * @phpstan-param list<string> $elements
	 */
	public static function groups( array $elements ): array {
		$groups = array();
		$meta   = array();
		foreach ( $elements as $element ) {
			if ( \in_array( $element, self::META, true ) ) {
				$meta[] = $element;
				continue;
			}
			if ( array() !== $meta ) {
				$groups[] = $meta;
				$meta     = array();
			}
			$groups[] = array( $element );
		}
		if ( array() !== $meta ) {
			$groups[] = $meta;
		}
		return $groups;
	}

	/**
	 * Überschrift-Ebene 2–6 (Standard 3).
	 *
	 * @param mixed $value Attribut `titleLevel`.
	 */
	public static function title_level( mixed $value ): int {
		return QueryBuilder::int_in( $value, 2, 6, 3 );
	}

	/**
	 * Bildgrösse (Standard `medium_large`).
	 *
	 * @param mixed $value Attribut `imageSize`.
	 */
	public static function image_size( mixed $value ): string {
		return \is_string( $value ) && \in_array( $value, self::IMAGE_SIZES, true ) ? $value : 'medium_large';
	}

	/**
	 * Reiner Text aus einem Attribut, sonst Standard.
	 *
	 * @param mixed  $value    Attribut.
	 * @param string $fallback Standard.
	 */
	public static function text( mixed $value, string $fallback ): string {
		$text = \is_string( $value ) ? \trim( \wp_strip_all_tags( $value ) ) : '';
		return '' === $text ? $fallback : \mb_substr( $text, 0, 100 );
	}

	/**
	 * HTML eines Eintrags.
	 *
	 * @param \WP_Post     $post       Beitrag.
	 * @param array<mixed> $attributes Attribute des Posts-Blocks.
	 */
	public function render( \WP_Post $post, array $attributes ): string {
		$elements = self::elements( $attributes['elements'] ?? null );
		$list     = 'list' === ( $attributes['layout'] ?? null );
		$url      = (string) \get_permalink( $post );
		$title    = \get_the_title( $post );

		$media = '';
		if ( \in_array( 'image', $elements, true ) && ( $list || 'image' === $elements[0] ) ) {
			$media    = $this->image( $post, $url, $attributes );
			$elements = \array_values( \array_diff( $elements, array( 'image' ) ) );
		}

		$body = '';
		foreach ( self::groups( $elements ) as $group ) {
			$body .= 1 === \count( $group ) && ! \in_array( $group[0], self::META, true )
				? $this->element( $group[0], $post, $url, $title, $attributes )
				: $this->meta( $group, $post );
		}

		return '<article class="cf65-posts__card' . ( '' !== $media ? ' has-image' : '' ) . '">'
			. $media
			. ( '' !== $body ? '<div class="cf65-posts__body">' . $body . '</div>' : '' )
			. '</article>';
	}

	/**
	 * Beitragsbild ('' wenn keins).
	 *
	 * @param \WP_Post     $post       Beitrag.
	 * @param string       $url        Link.
	 * @param array<mixed> $attributes Attribute.
	 */
	private function image( \WP_Post $post, string $url, array $attributes ): string {
		$id = (int) \get_post_thumbnail_id( $post );
		if ( $id <= 0 ) {
			return '';
		}
		$image = \wp_get_attachment_image(
			$id,
			self::image_size( $attributes['imageSize'] ?? null ),
			false,
			array(
				'alt'     => '',
				'loading' => 'lazy',
			)
		);
		if ( '' === $image ) {
			return '';
		}
		return '<a class="cf65-posts__image" href="' . \esc_url( $url ) . '" tabindex="-1" aria-hidden="true">' . $image . '</a>';
	}

	/**
	 * Einzelnes Element.
	 *
	 * @param string       $element    Element.
	 * @param \WP_Post     $post       Beitrag.
	 * @param string       $url        Link.
	 * @param string       $title      Titel (HTML aus get_the_title).
	 * @param array<mixed> $attributes Attribute.
	 */
	private function element( string $element, \WP_Post $post, string $url, string $title, array $attributes ): string {
		switch ( $element ) {
			case 'image':
				$image = $this->image( $post, $url, $attributes );
				return '' !== $image ? '<div class="cf65-posts__inline-image">' . $image . '</div>' : '';
			case 'title':
				$tag = 'h' . self::title_level( $attributes['titleLevel'] ?? null );
				return '<' . $tag . ' class="cf65-posts__title"><a href="' . \esc_url( $url ) . '">'
					. \wp_kses_post( $title ) . '</a></' . $tag . '>';
			case 'excerpt':
				$words   = QueryBuilder::int_in( $attributes['excerptLength'] ?? null, 5, 100, 20 );
				$excerpt = \wp_trim_words( \get_the_excerpt( $post ), $words, '…' );
				return '' !== $excerpt ? '<p class="cf65-posts__excerpt">' . \esc_html( $excerpt ) . '</p>' : '';
			case 'button':
				return '<a class="cf65-posts__button" href="' . \esc_url( $url ) . '">'
					. \esc_html( self::text( $attributes['buttonText'] ?? null, \__( 'Weiterlesen', 'cf65-blocks' ) ) )
					. '<span class="cf65-sr-only">: ' . \esc_html( \wp_strip_all_tags( $title ) ) . '</span></a>';
			default:
				return '';
		}
	}

	/**
	 * Meta-Zeile (Datum, Autor, Begriffe, Kommentare).
	 *
	 * @param array    $group Elemente.
	 * @param \WP_Post $post  Beitrag.
	 * @phpstan-param list<string> $group
	 */
	private function meta( array $group, \WP_Post $post ): string {
		$parts = array();
		foreach ( $group as $element ) {
			if ( 'date' === $element ) {
				$parts[] = '<time class="cf65-posts__date" datetime="' . \esc_attr( (string) \get_the_date( 'c', $post ) ) . '">'
					. \esc_html( (string) \get_the_date( '', $post ) ) . '</time>';
			} elseif ( 'author' === $element ) {
				$name = (string) \get_the_author_meta( 'display_name', (int) $post->post_author );
				if ( '' !== $name ) {
					$parts[] = '<span class="cf65-posts__author">' . \esc_html( $name ) . '</span>';
				}
			} elseif ( 'terms' === $element ) {
				$terms = $this->terms( $post );
				if ( '' !== $terms ) {
					$parts[] = '<span class="cf65-posts__terms">' . $terms . '</span>';
				}
			} elseif ( 'comments' === $element ) {
				$count   = (int) \get_comments_number( $post );
				$parts[] = '<span class="cf65-posts__comments">' . \esc_html(
					/* translators: %s: Anzahl Kommentare. */
					\sprintf( \_n( '%s Kommentar', '%s Kommentare', $count, 'cf65-blocks' ), \number_format_i18n( $count ) )
				) . '</span>';
			}
		}
		return array() !== $parts
			? '<p class="cf65-posts__meta">' . \implode( '<span class="cf65-posts__sep" aria-hidden="true"> · </span>', $parts ) . '</p>'
			: '';
	}

	/**
	 * Begriffe der ersten öffentlichen, hierarchischen Taxonomie (sonst der
	 * ersten öffentlichen), als Links.
	 *
	 * @param \WP_Post $post Beitrag.
	 */
	private function terms( \WP_Post $post ): string {
		$taxonomies = QueryEnvironment::public_taxonomies( $post->post_type );
		if ( array() === $taxonomies ) {
			return '';
		}
		$chosen = $taxonomies[0];
		foreach ( $taxonomies as $taxonomy ) {
			if ( \is_taxonomy_hierarchical( $taxonomy ) ) {
				$chosen = $taxonomy;
				break;
			}
		}
		$terms = \get_the_terms( $post, $chosen );
		if ( ! \is_array( $terms ) ) {
			return '';
		}
		$links = array();
		foreach ( \array_slice( $terms, 0, 3 ) as $term ) {
			$link    = \get_term_link( $term );
			$links[] = \is_string( $link )
				? '<a href="' . \esc_url( $link ) . '">' . \esc_html( $term->name ) . '</a>'
				: \esc_html( $term->name );
		}
		return \implode( ', ', $links );
	}
}
