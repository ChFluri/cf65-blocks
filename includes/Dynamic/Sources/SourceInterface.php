<?php
/**
 * Quelle: bestimmt, aus welchem Objekt gelesen wird (UMSETZPLAN Kap. 3.1).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Dynamic\Sources;

use Cf65\Blocks\Dynamic\Binding;
use Cf65\Blocks\Dynamic\ObjectRef;

/**
 * Registrierbar über den Filter `cf65_blocks/dynamic/sources`.
 */
interface SourceInterface {

	/**
	 * Kennung wie in der Bindung, z. B. `current-post`.
	 */
	public function id(): string;

	/**
	 * Anzeigename.
	 */
	public function label(): string;

	/**
	 * Objekt zur Bindung im gegebenen Block-Kontext.
	 *
	 * @param Binding              $binding Bindung.
	 * @param array<string, mixed> $context Block-Kontext (`postId`, `postType` …).
	 */
	public function resolve( Binding $binding, array $context ): ?ObjectRef;

	/**
	 * Objekt für die Feldliste im Editor (ID 0 = nur Typ bekannt).
	 *
	 * @param string $post_type Post-Typ des Editor-Kontexts ('' = unbekannt,
	 *                          `wp_template` … im Template-Editor).
	 * @param string $template  Slug des bearbeiteten Templates (z. B.
	 *                          `single-projekt`), sonst ''.
	 * @return ObjectRef|null Null = Quelle in diesem Kontext nicht anbieten.
	 */
	public function picker_ref( string $post_type, string $template = '' ): ?ObjectRef;
}
