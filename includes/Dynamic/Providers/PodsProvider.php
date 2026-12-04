<?php
/**
 * Provider „Pods“ (UMSETZPLAN Kap. 3.4, Entscheid E5).
 *
 * Feldliste aus dem Pod des Post-Typs bzw. der Taxonomie (eigene Typen von
 * Pods oder erweiterte bestehende wie `post` oder `category`). Die Bindung speichert den Feldnamen;
 * beim Lesen wird nur ein Feld aus dieser Liste akzeptiert. Felder mit
 * Zugriffsrechten in Pods (nur Admins, nur angemeldet, Rollen,
 * Capabilities) erscheinen nur, wenn der aktuelle Benutzer sie sehen darf.
 *
 * Relationen zu Beiträgen geben nur Beiträge aus, die der Betrachter sehen
 * darf ({@see ObjectPolicy}). Relationen zu Benutzern und anderen Objekten
 * werden nicht angeboten. Benutzer- und Settings-Pods sowie Traversal
 * (`relation.feld`) folgen mit den passenden Quellen.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Dynamic\Providers;

use Cf65\Blocks\Dynamic\Field;
use Cf65\Blocks\Dynamic\ObjectPolicy;
use Cf65\Blocks\Dynamic\ObjectRef;

/**
 * Pods-Felder an Beiträgen und Begriffen.
 */
final class PodsProvider implements ProviderInterface {

	public const ID = 'pods';

	/** Pods-Feldtyp → eigener Feldtyp (ohne `pick` und `file`, s. {@see self::field()}). */
	private const TYPES = array(
		'text'      => Field::TYPE_TEXT,
		'phone'     => Field::TYPE_TEXT,
		'email'     => Field::TYPE_TEXT,
		'paragraph' => Field::TYPE_TEXT,
		'wysiwyg'   => Field::TYPE_TEXT,
		'code'      => Field::TYPE_TEXT,
		'datetime'  => Field::TYPE_TEXT,
		'date'      => Field::TYPE_TEXT,
		'time'      => Field::TYPE_TEXT,
		'number'    => Field::TYPE_TEXT,
		'currency'  => Field::TYPE_TEXT,
		'color'     => Field::TYPE_TEXT,
		'slug'      => Field::TYPE_TEXT,
		'boolean'   => Field::TYPE_TEXT,
		'website'   => Field::TYPE_URL,
		'oembed'    => Field::TYPE_URL,
		'avatar'    => Field::TYPE_IMAGE,
	);

	/** Ziele von Relationsfeldern, die angeboten werden. */
	private const PICK_OBJECTS = array( 'post_type', 'taxonomy', 'custom-simple' );

	/** Maximale Anzahl Einträge, die aus Mehrfachwerten ausgegeben werden. */
	private const MAX_ITEMS = 50;

	/**
	 * Felder je Objekttyp und Pod (Request-Cache).
	 *
	 * @var array<string, list<Field>>
	 */
	private array $fields = array();

	/**
	 * Pods-Feldtyp (bei Relationen `pick:<ziel>`) je Feldname (Schlüssel wie
	 * bei `$fields`).
	 *
	 * @var array<string, array<string, string>>
	 */
	private array $pods_types = array();

	/**
	 * Konstruktor.
	 *
	 * @param PodsGateway  $pods   Zugriff auf Pods.
	 * @param ObjectPolicy $policy Sichtbarkeit verknüpfter Beiträge.
	 */
	public function __construct(
		private readonly PodsGateway $pods = new PodsGateway(),
		private readonly ObjectPolicy $policy = new ObjectPolicy()
	) {}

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
		return \__( 'Pods', 'cf65-blocks' );
	}

	/**
	 * {@inheritDoc}
	 */
	public function is_available(): bool {
		return $this->pods->is_available();
	}

	/**
	 * {@inheritDoc}
	 *
	 * @param ObjectRef $ref Objekt.
	 * @return list<Field>
	 */
	public function fields( ObjectRef $ref ): array {
		$pods = self::pods_of( $ref );
		if ( array() === $pods ) {
			return array();
		}
		$key = $ref->type . ':' . \implode( ',', $pods );
		if ( isset( $this->fields[ $key ] ) ) {
			return $this->fields[ $key ];
		}

		$pod_type   = ObjectRef::TYPE_TERM === $ref->type ? 'taxonomy' : 'post_type';
		$pod_fields = array();
		foreach ( $pods as $pod ) {
			$pod_fields = \array_merge( $pod_fields, $this->pods->fields( $pod, $pod_type ) );
		}

		$fields = array();
		$types  = array();
		foreach ( $pod_fields as $pods_field ) {
			$kind = self::kind( $pods_field );
			if ( null === $kind || isset( $types[ $pods_field['name'] ] ) ) {
				continue;
			}
			if ( 1 !== \preg_match( '/^[A-Za-z0-9][A-Za-z0-9_\-]{0,63}$/D', $pods_field['name'] ) ) {
				continue;
			}
			$label                        = '' !== $pods_field['label'] ? $pods_field['label'] : $pods_field['name'];
			$fields[]                     = new Field( $pods_field['name'], $label, $kind['type'] );
			$types[ $pods_field['name'] ] = $kind['pods'];
		}

		$this->fields[ $key ]     = $fields;
		$this->pods_types[ $key ] = $types;
		return $fields;
	}

	/**
	 * Pod-Namen des Objekts: Post-Typ bzw. Taxonomie(n).
	 *
	 * @param ObjectRef $ref Objekt.
	 * @return list<string>
	 */
	private static function pods_of( ObjectRef $ref ): array {
		if ( ObjectRef::TYPE_TERM === $ref->type ) {
			return Taxonomies::of( $ref );
		}
		$post_type = PostTypes::of( $ref );
		return '' !== $post_type ? array( $post_type ) : array();
	}

	/**
	 * {@inheritDoc}
	 *
	 * @param ObjectRef                            $ref   Objekt.
	 * @param Field                                $field Feld aus {@see self::fields()}.
	 * @param array<string, string|int|float|bool> $args  Optionen.
	 */
	public function value( ObjectRef $ref, Field $field, array $args ): mixed {
		$pods = self::pods_of( $ref );
		if ( 1 !== \count( $pods ) || $ref->id <= 0 ) {
			return null;
		}
		$pod = $pods[0];
		$key = $ref->type . ':' . $pod;
		if ( ! isset( $this->pods_types[ $key ] ) ) {
			$this->fields( $ref );
		}
		$pods_type = $this->pods_types[ $key ][ $field->name ] ?? null;
		if ( null === $pods_type ) {
			return null;
		}

		// Rohwert für Vergleiche (Conditional Display): gespeicherter Wert,
		// Ja/Nein als `1`/`0`, Datum als `Y-m-d`. Relationen und Links wie gewohnt.
		$raw  = true === ( $args['raw'] ?? null );
		$read = fn ( string $mode ): mixed => $this->pods->value( $pod, $ref->id, $field->name, $mode );

		return match ( true ) {
			'boolean' === $pods_type       => self::boolean( $read( PodsGateway::MODE_RAW ), $raw ),
			'pick:post_type' === $pods_type => $this->titles( $read( PodsGateway::MODE_IDS ) ),
			\str_starts_with( $pods_type, 'pick:' ) => self::scalar_text( $read( $raw ? PodsGateway::MODE_RAW : PodsGateway::MODE_DISPLAY ) ),
			Field::TYPE_IMAGE === $field->type => self::first_id( $read( PodsGateway::MODE_IDS ) ),
			Field::TYPE_URL === $field->type   => self::scalar_text( $read( PodsGateway::MODE_RAW ) ),
			default                        => self::scalar_text( $read( $raw ? PodsGateway::MODE_RAW : PodsGateway::MODE_DISPLAY ) ),
		};
	}

	/**
	 * Eigener Feldtyp und interner Pods-Typ, oder null (nicht unterstützt).
	 *
	 * @param array{name: string, label: string, type: string, pick_object: string, file_type: string} $pods_field Pods-Feld.
	 * @return array{type: string, pods: string}|null
	 */
	private static function kind( array $pods_field ): ?array {
		$type = $pods_field['type'];
		if ( 'pick' === $type ) {
			return \in_array( $pods_field['pick_object'], self::PICK_OBJECTS, true )
				? array(
					'type' => Field::TYPE_TEXT,
					'pods' => 'pick:' . $pods_field['pick_object'],
				)
				: null;
		}
		if ( 'file' === $type ) {
			// Nur Bild-Uploads (`images`, `images-any`) als Bild.
			return \str_starts_with( $pods_field['file_type'], 'images' )
				? array(
					'type' => Field::TYPE_IMAGE,
					'pods' => 'file',
				)
				: null;
		}
		return isset( self::TYPES[ $type ] )
			? array(
				'type' => self::TYPES[ $type ],
				'pods' => $type,
			)
			: null;
	}

	/**
	 * Ja/Nein-Feld.
	 *
	 * @param mixed $value Gespeicherter Wert.
	 * @param bool  $raw   Rohwert (`1`/`0`) statt Text.
	 */
	private static function boolean( mixed $value, bool $raw ): string {
		$on = \in_array( $value, array( true, 1, '1' ), true );
		if ( $raw ) {
			return $on ? '1' : '0';
		}
		return $on ? \__( 'Ja', 'cf65-blocks' ) : \__( 'Nein', 'cf65-blocks' );
	}

	/**
	 * Text aus einem Wert (Mehrfachwerte → kommagetrennte Liste).
	 *
	 * @param mixed $value Wert von Pods.
	 */
	private static function scalar_text( mixed $value ): string|int|float|null {
		if ( \is_string( $value ) || \is_int( $value ) || \is_float( $value ) ) {
			return '' === $value ? null : $value;
		}
		if ( \is_array( $value ) ) {
			$parts = array();
			foreach ( \array_slice( $value, 0, self::MAX_ITEMS ) as $item ) {
				if ( \is_string( $item ) || \is_int( $item ) || \is_float( $item ) ) {
					$parts[] = (string) $item;
				}
			}
			return array() === $parts ? null : \implode( ', ', $parts );
		}
		return null;
	}

	/**
	 * Erste Anhang-ID (Bildfeld, auch bei Mehrfach-Upload).
	 *
	 * @param mixed $value ID(s).
	 */
	private static function first_id( mixed $value ): ?int {
		return self::ids( $value )[0] ?? null;
	}

	/**
	 * Titel sichtbarer verknüpfter Beiträge, kommagetrennt.
	 *
	 * @param mixed $value Post-ID(s).
	 */
	private function titles( mixed $value ): ?string {
		$titles = array();
		foreach ( self::ids( $value ) as $id ) {
			if ( $this->policy->can_read( new ObjectRef( ObjectRef::TYPE_POST, $id ) ) ) {
				$titles[] = \get_the_title( $id );
			}
		}
		return array() === $titles ? null : \implode( ', ', $titles );
	}

	/**
	 * Positive IDs aus einem Wert.
	 *
	 * @param mixed $value ID, numerischer String oder Liste davon.
	 * @return list<int>
	 */
	private static function ids( mixed $value ): array {
		$ids = array();
		foreach ( \array_slice( \is_array( $value ) ? $value : array( $value ), 0, self::MAX_ITEMS ) as $item ) {
			if ( \is_string( $item ) && 1 === \preg_match( '/^[1-9][0-9]{0,18}$/D', $item ) ) {
				$item = (int) $item;
			}
			if ( \is_int( $item ) && $item > 0 ) {
				$ids[] = $item;
			}
		}
		return $ids;
	}
}
