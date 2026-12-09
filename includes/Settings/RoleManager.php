<?php
/**
 * Role Manager (UMSETZPLAN E20, Phase 9A): pro Rolle gesperrte cf65-Blöcke
 * und ausgeblendete Panels im Editor.
 *
 * Gespeichert werden Sperrlisten (Option `cf65_blocks_roles`), damit neue
 * Blöcke und Panels ohne Zutun erlaubt sind. Bei mehreren Rollen gilt das
 * Grosszügigste: gesperrt ist nur, was alle Rollen der Person sperren.
 *
 * Wirkt nur auf die Editor-Oberfläche: gesperrte Blöcke fehlen im Inserter
 * (`supports.inserter = false`), vorhandene bleiben bearbeitbar; ausgeblendete
 * Panels fehlen, gespeicherte Werte wirken weiter. Die Prüfungen beim
 * Speichern und Ausgeben (AttributeGuard, CapabilityGuard) bleiben unverändert.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Settings;

use Cf65\Blocks\Blocks\Registry;

/**
 * Sperrlisten pro Rolle.
 */
final class RoleManager {

	public const OPTION = 'cf65_blocks_roles';

	/** Ausblendbare Panels (Schlüssel wie im Editor, src/editor/roles.js). */
	public const PANELS = array( 'dynamic', 'conditions', 'motion', 'transform', 'shapes', 'customCss', 'blockStyles' );

	private const BLOCK_PATTERN = '#^cf65/[a-z0-9-]{1,64}$#';

	private const ROLE_PATTERN = '#^[a-z0-9_-]{1,64}$#';

	/**
	 * Gesperrtes der aktuellen Person (pro Anfrage zwischengespeichert).
	 *
	 * @var array{user: int, hidden: array{blocks: list<string>, panels: list<string>}}|null
	 */
	private static ?array $memo = null;

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_filter( 'register_block_type_args', array( $this, 'block_args' ), 10, 2 );
		\add_action( 'update_option_' . self::OPTION, array( self::class, 'flush' ) );
	}

	/**
	 * Zwischenspeicher leeren (nach dem Speichern, in Tests).
	 */
	public static function flush(): void {
		self::$memo = null;
	}

	/**
	 * Gesperrte Blöcke aus dem Inserter nehmen.
	 *
	 * @param array<string, mixed> $args Argumente des Blocktyps.
	 * @param string               $name Blockname.
	 * @return array<string, mixed>
	 */
	public function block_args( array $args, string $name ): array {
		if ( ! \str_starts_with( $name, Registry::BLOCK_PREFIX ) || ! \in_array( $name, self::hidden_for_current_user()['blocks'], true ) ) {
			return $args;
		}
		$supports             = \is_array( $args['supports'] ?? null ) ? $args['supports'] : array();
		$supports['inserter'] = false;
		$args['supports']     = $supports;
		return $args;
	}

	/**
	 * Gespeicherte Sperrlisten.
	 *
	 * @return array<string, array{blocks: list<string>, panels: list<string>}>
	 */
	public static function get(): array {
		return self::sanitize( \get_option( self::OPTION, array() ) );
	}

	/**
	 * Prüft die Sperrlisten. Rollen nur, wenn sie existieren (sofern bekannt),
	 * Blöcke nur mit cf65-Namen, Panels nur aus PANELS. Leere Einträge entfallen.
	 *
	 * @param mixed         $value Rohwert.
	 * @param string[]|null $roles Erlaubte Rollen (null: nur Format prüfen).
	 * @return array<string, array{blocks: list<string>, panels: list<string>}>
	 */
	public static function sanitize( mixed $value, ?array $roles = null ): array {
		$result = array();
		if ( ! \is_array( $value ) ) {
			return $result;
		}
		foreach ( $value as $role => $entry ) {
			$role = (string) $role;
			if ( 1 !== \preg_match( self::ROLE_PATTERN, $role ) || ( null !== $roles && ! \in_array( $role, $roles, true ) ) || ! \is_array( $entry ) ) {
				continue;
			}
			$blocks = self::strings( $entry['blocks'] ?? null, static fn ( string $name ): bool => 1 === \preg_match( self::BLOCK_PATTERN, $name ) );
			$panels = self::strings( $entry['panels'] ?? null, static fn ( string $key ): bool => \in_array( $key, self::PANELS, true ) );
			if ( $blocks || $panels ) {
				$result[ $role ] = array(
					'blocks' => $blocks,
					'panels' => $panels,
				);
			}
		}
		\ksort( $result );
		return $result;
	}

	/**
	 * Gesperrtes für eine Person mit diesen Rollen: nur, was alle Rollen
	 * sperren. Ohne Rolle ist nichts gesperrt.
	 *
	 * @param array<string, array{blocks: list<string>, panels: list<string>}> $config     Sperrlisten.
	 * @param string[]                                                         $user_roles Rollen der Person.
	 * @return array{blocks: list<string>, panels: list<string>}
	 */
	public static function hidden( array $config, array $user_roles ): array {
		$hidden = null;
		foreach ( \array_unique( $user_roles ) as $role ) {
			$entry  = $config[ $role ] ?? array(
				'blocks' => array(),
				'panels' => array(),
			);
			$hidden = null === $hidden ? $entry : array(
				'blocks' => \array_values( \array_intersect( $hidden['blocks'], $entry['blocks'] ) ),
				'panels' => \array_values( \array_intersect( $hidden['panels'], $entry['panels'] ) ),
			);
		}
		return $hidden ?? array(
			'blocks' => array(),
			'panels' => array(),
		);
	}

	/**
	 * Gesperrtes für die angemeldete Person.
	 *
	 * @return array{blocks: list<string>, panels: list<string>}
	 */
	public static function hidden_for_current_user(): array {
		$user = \wp_get_current_user();
		if ( null === self::$memo || self::$memo['user'] !== $user->ID ) {
			$roles      = $user->exists() ? \array_values( \array_map( 'strval', $user->roles ) ) : array();
			self::$memo = array(
				'user'   => $user->ID,
				'hidden' => self::hidden( self::get(), $roles ),
			);
		}
		return self::$memo['hidden'];
	}

	/**
	 * Rollen für die Einstellungsseite.
	 *
	 * @return list<array{slug: string, name: string}>
	 */
	public static function roles(): array {
		$list = array();
		foreach ( \wp_roles()->get_names() as $slug => $name ) {
			$list[] = array(
				'slug' => (string) $slug,
				'name' => \translate_user_role( (string) $name ),
			);
		}
		return $list;
	}

	/**
	 * Wählbare Blöcke: cf65-Blöcke ohne festen Elternblock (Unterblöcke
	 * folgen ihrem Elternblock), nach Titel sortiert.
	 *
	 * @return list<array{name: string, title: string}>
	 */
	public static function blocks(): array {
		$list = array();
		foreach ( \WP_Block_Type_Registry::get_instance()->get_all_registered() as $name => $type ) {
			if ( ! \str_starts_with( (string) $name, Registry::BLOCK_PREFIX ) || ! empty( $type->parent ) || ! empty( $type->ancestor ) ) {
				continue;
			}
			// Zusatz „(cf65)“ ist in dieser Liste überflüssig.
			$title  = \trim( (string) \preg_replace( '#\s*\(cf65\)$#', '', $type->title ) );
			$list[] = array(
				'name'  => (string) $name,
				'title' => '' !== $title ? $title : (string) $name,
			);
		}
		\usort( $list, static fn ( array $a, array $b ): int => \strcasecmp( $a['title'], $b['title'] ) );
		return $list;
	}

	/**
	 * Eindeutige, sortierte Zeichenketten, die die Prüfung bestehen.
	 *
	 * @param mixed                  $value Rohwert.
	 * @param callable(string): bool $valid Prüfung.
	 * @return list<string>
	 */
	private static function strings( mixed $value, callable $valid ): array {
		if ( ! \is_array( $value ) ) {
			return array();
		}
		$list = \array_values( \array_unique( \array_filter( $value, static fn ( mixed $item ): bool => \is_string( $item ) && $valid( $item ) ) ) );
		\sort( $list );
		return $list;
	}
}
