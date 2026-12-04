<?php
/**
 * Quelle „Aktueller Begriff“: der Begriff eines Taxonomie-Archivs
 * (Kategorie, Schlagwort, eigene Taxonomie), UMSETZPLAN Kap. 3.3.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Dynamic\Sources;

use Cf65\Blocks\Dynamic\Binding;
use Cf65\Blocks\Dynamic\ObjectRef;

/**
 * Liefert den abgefragten Begriff (`get_queried_object()`), auch im Query
 * Loop eines Archiv-Templates. Ausserhalb von Begriff-Archiven kein Objekt.
 */
final class CurrentTermSource implements SourceInterface {

	public const ID = 'current-term';

	/** Editor-Kontexte, in denen die Quelle angeboten wird (Templates). */
	private const PICKER_POST_TYPES = array( '', 'wp_template', 'wp_template_part' );

	/**
	 * {@inheritDoc}
	 */
	public function id(): string {
		return self::ID;
	}

	/**
	 * {@inheritDoc}
	 */
	public function label(): string {
		return \__( 'Archiv-Begriff', 'cf65-blocks' );
	}

	/**
	 * {@inheritDoc}
	 *
	 * @param Binding              $binding Bindung.
	 * @param array<string, mixed> $context Block-Kontext.
	 */
	public function resolve( Binding $binding, array $context ): ?ObjectRef {
		if ( ! \is_category() && ! \is_tag() && ! \is_tax() ) {
			return null;
		}
		$term = \get_queried_object();
		if ( ! $term instanceof \WP_Term ) {
			return null;
		}
		return new ObjectRef( ObjectRef::TYPE_TERM, $term->term_id, $term->taxonomy );
	}

	/**
	 * {@inheritDoc}
	 *
	 * Nur in Templates: In einem Beitrag gibt es keinen Archiv-Begriff.
	 *
	 * @param string $post_type Post-Typ des Editor-Kontexts.
	 * @param string $template  Template-Slug.
	 */
	public function picker_ref( string $post_type, string $template = '' ): ?ObjectRef {
		return \in_array( $post_type, self::PICKER_POST_TYPES, true )
			? new ObjectRef( ObjectRef::TYPE_TERM, 0 )
			: null;
	}
}
