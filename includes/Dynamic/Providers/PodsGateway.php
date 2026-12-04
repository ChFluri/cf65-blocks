<?php
/**
 * Dünne Schicht über die Pods-API (für {@see PodsProvider}).
 *
 * Kapselt alle Aufrufe von `pods_api()` und `pods()`, damit der Provider
 * ohne Pods testbar bleibt. Pods liefert Felder als `Pods\Whatsit\Field`
 * (ArrayAccess) oder, in älteren Versionen, als Arrays; beides wird hier in
 * einfache Arrays übersetzt.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Dynamic\Providers;

/**
 * Zugriff auf Pods.
 */
class PodsGateway {

	public const MODE_DISPLAY = 'display';
	public const MODE_RAW     = 'raw';
	public const MODE_IDS     = 'ids';

	/**
	 * Geladene Pods-Datensätze (Request-Cache, Schlüssel `pod:id`).
	 *
	 * @var array<string, \Pods|null>
	 */
	private array $records = array();

	/**
	 * Ob Pods aktiv ist.
	 */
	public function is_available(): bool {
		return \function_exists( 'pods' ) && \function_exists( 'pods_api' );
	}

	/**
	 * Felder eines Pods, die der aktuelle Benutzer sehen darf.
	 *
	 * @param string $pod  Pod-Name (= Post-Typ bzw. Taxonomie).
	 * @param string $type Erwarteter Pod-Typ (`post_type`, `taxonomy`).
	 * @return list<array{name: string, label: string, type: string, pick_object: string, file_type: string}>
	 */
	public function fields( string $pod, string $type = 'post_type' ): array {
		$api = \pods_api();
		if ( ! $api instanceof \PodsAPI ) {
			return array();
		}
		try {
			$data = $api->load_pod( array( 'name' => $pod ), false );
		} catch ( \Throwable ) {
			return array();
		}
		if ( self::arg( $data, 'type' ) !== $type ) {
			return array();
		}

		$fields = self::arg( $data, 'fields' );
		$list   = array();
		foreach ( \is_iterable( $fields ) ? $fields : array() as $field ) {
			if ( ! \is_array( $field ) && ! $field instanceof \ArrayAccess ) {
				continue;
			}
			if ( \function_exists( 'pods_permission' ) && ! \pods_permission( $field ) ) {
				continue;
			}
			$list[] = array(
				'name'        => self::string_arg( $field, 'name' ),
				'label'       => self::string_arg( $field, 'label' ),
				'type'        => self::string_arg( $field, 'type' ),
				'pick_object' => self::string_arg( $field, 'pick_object' ),
				'file_type'   => self::string_arg( $field, 'file_type' ),
			);
		}
		return $list;
	}

	/**
	 * Wert eines Feldes.
	 *
	 * - `display`: wie Pods ihn anzeigt (formatiert, Mehrfachwerte als Liste)
	 * - `raw`: gespeicherter Wert (für Vergleiche)
	 * - `ids`: IDs verknüpfter Objekte bzw. Anhänge
	 *
	 * @param string $pod   Pod-Name.
	 * @param int    $id    Objekt-ID.
	 * @param string $field Feldname.
	 * @param string $mode  Modus (`display`, `raw`, `ids`).
	 */
	public function value( string $pod, int $id, string $field, string $mode ): mixed {
		$record = $this->record( $pod, $id );
		if ( null === $record ) {
			return null;
		}
		try {
			return match ( $mode ) {
				self::MODE_DISPLAY => $record->display( $field ),
				self::MODE_IDS     => $record->field(
					array(
						'name'   => $field,
						'output' => 'ids',
					)
				),
				default            => $record->field( $field, null, true ),
			};
		} catch ( \Throwable ) {
			return null;
		}
	}

	/**
	 * Pods-Datensatz (einmal pro Request geladen).
	 *
	 * @param string $pod Pod-Name.
	 * @param int    $id  Objekt-ID.
	 */
	private function record( string $pod, int $id ): ?\Pods {
		$key = $pod . ':' . $id;
		if ( ! \array_key_exists( $key, $this->records ) ) {
			try {
				$record = \pods( $pod, $id, false );
			} catch ( \Throwable ) {
				$record = null;
			}
			$this->records[ $key ] = $record instanceof \Pods && $record->valid() && $record->exists() ? $record : null;
		}
		return $this->records[ $key ];
	}

	/**
	 * Argument eines Pods-Objekts (Whatsit oder Array).
	 *
	 * @param mixed  $data Objekt.
	 * @param string $key  Argument.
	 */
	private static function arg( mixed $data, string $key ): mixed {
		if ( \is_array( $data ) ) {
			return $data[ $key ] ?? null;
		}
		if ( \is_object( $data ) && \method_exists( $data, 'get_arg' ) ) {
			return $data->get_arg( $key );
		}
		if ( $data instanceof \ArrayAccess ) {
			return $data->offsetExists( $key ) ? $data->offsetGet( $key ) : null;
		}
		return null;
	}

	/**
	 * Argument als String ('' wenn nicht gesetzt).
	 *
	 * @param mixed  $data Objekt.
	 * @param string $key  Argument.
	 */
	private static function string_arg( mixed $data, string $key ): string {
		$value = self::arg( $data, $key );
		return \is_string( $value ) ? $value : '';
	}
}
