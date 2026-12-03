<?php
/**
 * Conditional Display (UMSETZPLAN Kap. 4.6): Block nur unter Bedingungen
 * ausgeben.
 *
 * - Registriert das Attribut `cf65Conditions` für alle cf65-Blöcke und –
 *   abschaltbar über den Filter `cf65_blocks/conditions/core_blocks` – für
 *   alle übrigen Blöcke (Core, andere Plugins).
 * - Wertet die Bedingungen auf `pre_render_block` aus: Ein ausgeblendeter
 *   Block wird gar nicht gerendert (auch nicht seine inneren Blöcke) und
 *   erzeugt kein Markup – sein Inhalt erscheint nie im HTML (Kap. 7.3).
 * - Liefert dem Editor Auswahllisten (Rollen, Post-Typen, Taxonomien,
 *   Templates, eigene Bedingungen).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Conditions;

use Cf65\Blocks\Blocks\Registry;
use Cf65\Blocks\Debug\Profiling;

/**
 * Hooks für Conditional Display.
 */
final class ConditionalDisplay {

	/** Priorität auf `pre_render_block`. */
	public const PRIORITY = \PHP_INT_MAX - 1;

	/**
	 * Konstruktor.
	 *
	 * @param Evaluator         $evaluator Auswertung.
	 * @param ConditionRegistry $custom    Eigene Bedingungen.
	 */
	public function __construct(
		private readonly Evaluator $evaluator,
		private readonly ConditionRegistry $custom
	) {}

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_filter( 'register_block_type_args', array( $this, 'add_attribute' ), 10, 2 );
		// Späte Priorität: Core-Filter auf `pre_render_block` (z. B.
		// `_wp_add_block_level_preset_styles`, Priorität 10) geben pauschal
		// null zurück und würden ein früheres Ausblenden wieder aufheben.
		// Nur der Debug-Timer (PHP_INT_MAX) läuft danach.
		\add_filter( 'pre_render_block', array( $this, 'pre_render' ), self::PRIORITY, 3 );
		\add_action( 'enqueue_block_editor_assets', array( $this, 'editor_data' ), 20 );
	}

	/**
	 * Ob Bedingungen auch für Blöcke ausserhalb von cf65 gelten.
	 */
	public static function core_blocks(): bool {
		/**
		 * Conditional Display auch für Core-Blöcke und Blöcke anderer Plugins.
		 *
		 * @param bool $enabled Standard: true.
		 */
		return true === \apply_filters( 'cf65_blocks/conditions/core_blocks', true );
	}

	/**
	 * `register_block_type_args`: Attribut `cf65Conditions` ergänzen.
	 *
	 * @param array<string, mixed> $args Argumente des Blocktyps.
	 * @param string               $name Blockname.
	 * @return array<string, mixed>
	 */
	public function add_attribute( array $args, string $name ): array {
		if ( ! \str_starts_with( $name, Registry::BLOCK_PREFIX ) && ! self::core_blocks() ) {
			return $args;
		}
		$attributes = \is_array( $args['attributes'] ?? null ) ? $args['attributes'] : array();
		if ( ! \array_key_exists( Rules::ATTRIBUTE, $attributes ) ) {
			$attributes[ Rules::ATTRIBUTE ] = array( 'type' => 'object' );
			$args['attributes']             = $attributes;
		}
		return $args;
	}

	/**
	 * `pre_render_block`: leerer String = Block (samt inneren Blöcken) wird
	 * nicht gerendert.
	 *
	 * @param string|null    $pre_render   Bisheriges Ergebnis.
	 * @param array<mixed>   $parsed_block Geparster Block.
	 * @param \WP_Block|null $parent_block Elternblock (Kontext, z. B. Query Loop).
	 */
	public function pre_render( ?string $pre_render, array $parsed_block, ?\WP_Block $parent_block = null ): ?string {
		$attrs = $parsed_block['attrs'] ?? null;
		if ( null !== $pre_render || ! \is_array( $attrs ) || ! \array_key_exists( Rules::ATTRIBUTE, $attrs ) ) {
			return $pre_render;
		}
		$name = $parsed_block['blockName'] ?? null;
		if ( ! \is_string( $name ) || ( ! \str_starts_with( $name, Registry::BLOCK_PREFIX ) && ! self::core_blocks() ) ) {
			return $pre_render;
		}

		$profiler = Profiling::get();
		$start    = $profiler->enabled() ? \hrtime( true ) : 0;
		$visible  = $this->evaluator->visible( $attrs[ Rules::ATTRIBUTE ], self::context( $parent_block ) );

		if ( $profiler->enabled() ) {
			$profiler->record( 'conditions', ( \hrtime( true ) - $start ) / 1e6 );
			if ( ! $visible ) {
				$profiler->record( 'conditions_hidden', 0.0 );
			}
		}
		return $visible ? null : '';
	}

	/**
	 * Kontext des Blocks: `postId`/`postType` aus dem Elternblock (Query
	 * Loop), sonst leer (die Auswertung nimmt dann den aktuellen Beitrag).
	 *
	 * @param \WP_Block|null $parent_block Elternblock.
	 * @return array<string, mixed>
	 */
	private static function context( ?\WP_Block $parent_block ): array {
		$context = null !== $parent_block && \is_array( $parent_block->context ) ? $parent_block->context : array();
		$result  = array();
		if ( \is_int( $context['postId'] ?? null ) && $context['postId'] > 0 ) {
			$result['postId'] = $context['postId'];
			if ( \is_string( $context['postType'] ?? null ) ) {
				$result['postType'] = $context['postType'];
			}
		}
		return $result;
	}

	/**
	 * Auswahllisten für den Editor (`window.cf65BlocksConditions`).
	 */
	public function editor_data(): void {
		if ( ! \wp_script_is( 'cf65-blocks-editor', 'enqueued' ) ) {
			return;
		}
		\wp_add_inline_script(
			'cf65-blocks-editor',
			'window.cf65BlocksConditions = ' . \wp_json_encode( $this->options(), JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES ) . ';',
			'before'
		);
	}

	/**
	 * Auswahllisten.
	 *
	 * @return array{coreBlocks: bool, roles: list<array{value: string, label: string}>, postTypes: list<array{value: string, label: string}>, taxonomies: list<array{value: string, label: string, rest: string}>, templates: list<array{value: string, label: string}>, custom: list<array{value: string, label: string}>}
	 */
	public function options(): array {
		$roles = array();
		foreach ( \wp_roles()->get_names() as $slug => $label ) {
			$roles[] = array(
				'value' => (string) $slug,
				'label' => \translate_user_role( (string) $label ),
			);
		}

		$post_types = array();
		foreach ( \get_post_types( array( 'public' => true ), 'objects' ) as $type ) {
			if ( 'attachment' !== $type->name ) {
				$post_types[] = array(
					'value' => $type->name,
					'label' => (string) $type->labels->singular_name,
				);
			}
		}

		$taxonomies = array();
		foreach ( \get_taxonomies(
			array(
				'public'       => true,
				'show_in_rest' => true,
			),
			'objects'
		) as $taxonomy ) {
			$taxonomies[] = array(
				'value' => $taxonomy->name,
				'label' => (string) $taxonomy->labels->singular_name,
				'rest'  => \is_string( $taxonomy->rest_base ) && '' !== $taxonomy->rest_base ? $taxonomy->rest_base : $taxonomy->name,
			);
		}

		return array(
			'coreBlocks' => self::core_blocks(),
			'roles'      => $roles,
			'postTypes'  => $post_types,
			'taxonomies' => $taxonomies,
			'templates'  => self::templates(),
			'custom'     => $this->custom->options(),
		);
	}

	/**
	 * Seitentemplates des Themes (klassisch und theme.json `customTemplates`).
	 *
	 * @return list<array{value: string, label: string}>
	 */
	private static function templates(): array {
		$list = array(
			'default' => array(
				'value' => 'default',
				'label' => \__( 'Standard-Template', 'cf65-blocks' ),
			),
		);
		foreach ( \wp_get_theme()->get_post_templates() as $templates ) {
			foreach ( $templates as $file => $name ) {
				$list[ (string) $file ] = array(
					'value' => (string) $file,
					'label' => (string) $name,
				);
			}
		}
		if ( \function_exists( 'wp_get_theme_data_custom_templates' ) ) {
			foreach ( \wp_get_theme_data_custom_templates() as $slug => $template ) {
				$list[ (string) $slug ] = array(
					'value' => (string) $slug,
					'label' => \is_string( $template['title'] ?? null ) ? $template['title'] : (string) $slug,
				);
			}
		}
		return \array_values( $list );
	}
}
