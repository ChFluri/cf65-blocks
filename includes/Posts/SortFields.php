<?php
/**
 * Felder, nach denen der Posts-Block sortieren darf: die Felder, die
 * Dynamic Content für den Post-Typ kennt (ACF, Pods, registrierte
 * Meta-Felder mit `show_in_rest`). Beliebige Meta-Schlüssel sind nicht
 * erlaubt – sonst liesse sich über die Reihenfolge auf private Werte
 * schliessen.
 *
 * Pods-Felder sortieren nur, wenn der Pod seine Werte als Meta speichert
 * (Standard bei erweiterten Post-Typen), nicht bei Tabellen-Speicher.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Posts;

use Cf65\Blocks\Dynamic\DynamicRegistry;
use Cf65\Blocks\Dynamic\ObjectRef;
use Cf65\Blocks\Dynamic\Providers\AcfProvider;
use Cf65\Blocks\Dynamic\Providers\PodsProvider;
use Cf65\Blocks\Dynamic\Providers\PostMetaProvider;

/**
 * Sortierbare Felder je Post-Typ.
 */
final class SortFields {

	private const PROVIDERS = array( AcfProvider::ID, PodsProvider::ID, PostMetaProvider::ID );

	/**
	 * Cache je Post-Typ.
	 *
	 * @var array<string, array<string, string>>
	 */
	private array $cache = array();

	/**
	 * Konstruktor.
	 *
	 * @param DynamicRegistry $registry Provider.
	 */
	public function __construct( private readonly DynamicRegistry $registry ) {}

	/**
	 * Meta-Schlüssel → Bezeichnung.
	 *
	 * @param string $type Post-Typ.
	 * @return array<string, string>
	 */
	public function for_post_type( string $type ): array {
		if ( isset( $this->cache[ $type ] ) ) {
			return $this->cache[ $type ];
		}
		$fields = array();
		$ref    = new ObjectRef( ObjectRef::TYPE_POST, 0, $type );
		foreach ( self::PROVIDERS as $id ) {
			$provider = $this->registry->provider( $id );
			if ( null === $provider ) {
				continue;
			}
			foreach ( $provider->fields( $ref ) as $field ) {
				if ( 1 === \preg_match( '/^[A-Za-z0-9][A-Za-z0-9_\-]{0,63}$/D', $field->name ) && ! isset( $fields[ $field->name ] ) ) {
					$fields[ $field->name ] = $field->label;
				}
			}
		}
		$this->cache[ $type ] = $fields;
		return $fields;
	}
}
