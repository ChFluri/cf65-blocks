<?php
/**
 * Laufzeit-Anreicherung für cf65/tabs (UMSETZPLAN Kap. 2.2, Schicht 1):
 * Gespeichert sind nur Abschnitte (cf65/tab) mit Überschrift. Beim Rendern
 * kommen dazu:
 * - die Reiterleiste (`role="tablist"`, je ein `<button role="tab">` mit dem
 *   Titel des Abschnitts),
 * - an den Abschnitten `role="tabpanel"`, IDs, `aria-labelledby`, `hidden`,
 * - Interactivity-Direktiven (Store `cf65/tabs`, src/blocks/tabs/view.js).
 *
 * Die Kindblöcke rendern vor dem Elternblock; jeder Tab meldet dabei seinen
 * Titel (HTML aus dem Inhalt, also inkl. ersetzter dynamischer Felder) unter
 * der ID seiner Tabs an. Abschnitte verschachtelter Tabs haben ihre Rolle
 * schon und werden übersprungen.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Blocks;

use Cf65\Blocks\Security\Sanitizer;

/**
 * `render_block`-Filter für Tabs.
 */
final class TabsRenderer {

	public const TABS = 'cf65/tabs';

	public const TAB = 'cf65/tab';

	public const STORE = 'cf65/tabs';

	/**
	 * Gemeldete Titel je Tabs-ID (in Reihenfolge).
	 *
	 * @var array<string, list<string>>
	 */
	private array $titles = array();

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_filter( 'render_block', array( $this, 'render' ), 10, 3 );
	}

	/**
	 * `render_block`-Filter.
	 *
	 * @param string         $content  Gerendertes HTML.
	 * @param array<mixed>   $block    Geparster Block.
	 * @param \WP_Block|null $instance Blockinstanz (Attribute inkl. Standardwerte, Kontext).
	 */
	public function render( string $content, array $block, ?\WP_Block $instance = null ): string {
		$name = $block['blockName'] ?? null;
		if ( self::TAB === $name ) {
			$context = null !== $instance ? $instance->context : array();
			$this->titles[ self::key( $context['cf65/tabsId'] ?? null ) ][] = self::extract_title( $content );
			return $content;
		}
		if ( self::TABS !== $name ) {
			return $content;
		}

		$attributes = null !== $instance ? $instance->attributes : ( \is_array( $block['attrs'] ?? null ) ? $block['attrs'] : array() );
		$key        = self::key( $attributes['uniqueId'] ?? null );
		$titles     = $this->titles[ $key ] ?? array();
		unset( $this->titles[ $key ] );
		if ( array() === $titles ) {
			return $content;
		}
		return $this->enhance( $content, $titles, $attributes );
	}

	/**
	 * Schlüssel für die Zuordnung Tab → Tabs.
	 *
	 * @param mixed $unique_id uniqueId der Tabs.
	 */
	public static function key( mixed $unique_id ): string {
		return Sanitizer::unique_id( $unique_id ) ?? '';
	}

	/**
	 * Inneres HTML der Titel-Überschrift eines Tabs ('' wenn keine).
	 *
	 * Der Titel steht laut Markup-Vertrag vor dem Inhalt; eine Überschrift
	 * kann keine Überschrift enthalten.
	 *
	 * @param string $html Gerendertes HTML des Tabs.
	 */
	public static function extract_title( string $html ): string {
		if ( 1 !== \preg_match( '#<(h[2-6])\b[^>]*\bclass="[^"]*\bcf65-tab__title\b[^"]*"[^>]*>(.*?)</\1>#si', $html, $match ) ) {
			return '';
		}
		return \trim( $match[2] );
	}

	/**
	 * Index des Start-Tabs (begrenzt auf die vorhandenen).
	 *
	 * @param mixed $active_tab Attribut `activeTab`.
	 * @param int   $count      Anzahl Tabs.
	 */
	public static function start_index( mixed $active_tab, int $count ): int {
		$index = \is_int( $active_tab ) || ( \is_float( $active_tab ) && \floor( $active_tab ) === $active_tab ) ? (int) $active_tab : 0;
		return \max( 0, \min( $index, $count - 1 ) );
	}

	/**
	 * Fügt HTML direkt nach dem öffnenden Tag des Wrappers ein.
	 *
	 * @param string $html   HTML mit Wrapper.
	 * @param string $insert Einzufügendes HTML.
	 */
	public static function insert_after_open_tag( string $html, string $insert ): string {
		// Öffnendes Tag; Attributwerte in Anführungszeichen dürfen `>` enthalten.
		if ( 1 !== \preg_match( '#^\s*<[a-z][a-z0-9-]*(?:[^>"\']|"[^"]*"|\'[^\']*\')*>#i', $html, $match ) ) {
			return $html;
		}
		$position = \strlen( $match[0] );
		return \substr( $html, 0, $position ) . $insert . \substr( $html, $position );
	}

	/**
	 * Reiterleiste.
	 *
	 * @param list<array{id: string, button: string, title: string}> $tabs     Tabs.
	 * @param string                                                 $active   ID des aktiven Panels.
	 * @param bool                                                   $vertical Senkrechte Leiste.
	 */
	public static function tablist( array $tabs, string $active, bool $vertical ): string {
		$html = '<div class="cf65-tabs__list" role="tablist"' . ( $vertical ? ' aria-orientation="vertical"' : '' ) . '>';
		foreach ( $tabs as $tab ) {
			$selected = $tab['id'] === $active;
			$html    .= '<button type="button" role="tab" class="cf65-tabs__tab"'
				. ' id="' . \esc_attr( $tab['button'] ) . '"'
				. ' aria-controls="' . \esc_attr( $tab['id'] ) . '"'
				. ' aria-selected="' . ( $selected ? 'true' : 'false' ) . '"'
				. ' tabindex="' . ( $selected ? '0' : '-1' ) . '"'
				. ' ' . \wp_interactivity_data_wp_context( array( 'tab' => $tab['id'] ) )
				. ' data-wp-bind--aria-selected="state.isActive"'
				. ' data-wp-bind--tabindex="state.tabIndex"'
				. ' data-wp-on--click="actions.select"'
				. ' data-wp-on--keydown="actions.onKeydown">'
				. $tab['title']
				. '</button>';
		}
		return $html . '</div>';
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
		$done      = true;
		$is_active = static function (): bool {
			$context = \wp_interactivity_get_context( self::STORE );
			return isset( $context['active'], $context['tab'] ) && $context['active'] === $context['tab'];
		};
		\wp_interactivity_state(
			self::STORE,
			array(
				'isActive' => $is_active,
				'tabIndex' => static fn (): int => $is_active() ? 0 : -1,
			)
		);
	}

	/**
	 * Reiterleiste, Rollen und Direktiven ergänzen.
	 *
	 * @param string       $content    HTML der Tabs (mit gerenderten Abschnitten).
	 * @param string[]     $titles     Titel der Abschnitte (Liste).
	 * @param array<mixed> $attributes Attribute der Tabs.
	 */
	private function enhance( string $content, array $titles, array $attributes ): string {
		$titles   = \array_values( $titles );
		$count    = \count( $titles );
		$vertical = 'vertical' === ( $attributes['orientation'] ?? null );
		$start    = self::start_index( $attributes['activeTab'] ?? 0, $count );

		// Durchgang 1: Abschnitte finden (IDs: eigener Anker, sonst erzeugt).
		$tags  = new \WP_HTML_Tag_Processor( $content );
		$panel = array();
		if ( ! $tags->next_tag() ) {
			return $content;
		}
		$found = 0;
		while ( $found < $count && $tags->next_tag( array( 'class_name' => 'cf65-tab' ) ) ) {
			if ( null !== $tags->get_attribute( 'role' ) ) {
				continue;
			}
			$id      = $tags->get_attribute( 'id' );
			$panel[] = \is_string( $id ) && '' !== $id ? $id : \wp_unique_id( 'cf65-tabpanel-' );
			++$found;
		}
		if ( array() === $panel ) {
			return $content;
		}
		$active = $panel[ \min( $start, $found - 1 ) ];

		// Durchgang 2: Attribute setzen.
		$tags = new \WP_HTML_Tag_Processor( $content );
		$tags->next_tag();
		$tags->set_attribute( 'data-wp-interactive', self::STORE );
		$tags->set_attribute(
			'data-wp-context',
			(string) \wp_json_encode(
				array(
					'active'   => $active,
					'vertical' => $vertical,
				),
				JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_HEX_AMP
			)
		);
		$tags->set_attribute( 'data-wp-init', 'callbacks.fromHash' );
		$tags->set_attribute( 'data-wp-on-window--hashchange', 'callbacks.fromHash' );

		$tabs  = array();
		$index = 0;
		while ( $index < $found && $tags->next_tag( array( 'class_name' => 'cf65-tab' ) ) ) {
			if ( null !== $tags->get_attribute( 'role' ) ) {
				continue;
			}
			$id     = $panel[ $index ];
			$button = \wp_unique_id( 'cf65-tab-' );
			$tags->set_attribute( 'id', $id );
			$tags->set_attribute( 'role', 'tabpanel' );
			$tags->set_attribute( 'aria-labelledby', $button );
			$tags->set_attribute( 'tabindex', '0' );
			$tags->set_attribute( 'data-wp-context', (string) \wp_json_encode( array( 'tab' => $id ), JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_HEX_AMP ) );
			$tags->set_attribute( 'data-wp-bind--hidden', '!state.isActive' );
			if ( $id !== $active ) {
				$tags->set_attribute( 'hidden', true );
			}
			$tabs[] = array(
				'id'     => $id,
				'button' => $button,
				'title'  => '' !== $titles[ $index ] ? $titles[ $index ] : \esc_html(
					/* translators: %d: Nummer des Tabs. */
					\sprintf( \__( 'Tab %d', 'cf65-blocks' ), $index + 1 )
				),
			);
			++$index;
		}

		self::register_state();
		return self::insert_after_open_tag( $tags->get_updated_html(), self::tablist( $tabs, $active, $vertical ) );
	}
}
