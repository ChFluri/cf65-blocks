<?php
/**
 * Laufzeit-Anreicherung für cf65/accordion-item: „Immer nur einen Eintrag
 * öffnen“ über das native `name`-Attribut von `<details>` (exklusive
 * Gruppe) – ganz ohne JavaScript.
 *
 * Der Eintrag erhält Accordion-ID und Einstellung per Block-Kontext; so
 * bleiben verschachtelte Accordions unabhängig.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Blocks;

use Cf65\Blocks\Security\Sanitizer;

/**
 * `render_block`-Filter für Accordion-Einträge.
 */
final class AccordionRenderer {

	public const ITEM = 'cf65/accordion-item';

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_filter( 'render_block', array( $this, 'render' ), 10, 3 );
	}

	/**
	 * Gruppenname für `<details name>` oder null (nicht exklusiv).
	 *
	 * @param array<mixed> $context Block-Kontext des Eintrags.
	 */
	public static function group_name( array $context ): ?string {
		if ( true !== ( $context['cf65/accordionExclusive'] ?? null ) ) {
			return null;
		}
		$id = Sanitizer::unique_id( $context['cf65/accordionId'] ?? null );
		return null === $id ? null : 'cf65-accordion-' . $id;
	}

	/**
	 * `render_block`-Filter.
	 *
	 * @param string         $content  Gerendertes HTML.
	 * @param array<mixed>   $block    Geparster Block.
	 * @param \WP_Block|null $instance Blockinstanz (mit Kontext).
	 */
	public function render( string $content, array $block, ?\WP_Block $instance = null ): string {
		if ( self::ITEM !== ( $block['blockName'] ?? null ) || null === $instance ) {
			return $content;
		}
		$name = self::group_name( $instance->context );
		if ( null === $name ) {
			return $content;
		}
		$tags = new \WP_HTML_Tag_Processor( $content );
		if ( ! $tags->next_tag( array( 'tag_name' => 'details' ) ) ) {
			return $content;
		}
		$tags->set_attribute( 'name', $name );
		return $tags->get_updated_html();
	}
}
