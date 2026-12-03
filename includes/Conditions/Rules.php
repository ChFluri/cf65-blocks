<?php
/**
 * Schema und Bereinigung der Bedingungen eines Blocks (UMSETZPLAN Kap. 4.6).
 *
 * Gespeichert im Block-Attribut `cf65Conditions`:
 *
 *     {
 *       "mode": "show" | "hide",      // Anzeigen wenn / Ausblenden wenn
 *       "relation": "all" | "any",    // alle (UND) / eine (ODER)
 *       "rules": [ { "type": "login", "state": "in" }, … ]
 *     }
 *
 * Regeltypen und ihre Felder: siehe {@see self::rule()}. Die Prüfung ist rein
 * strukturell; ob z. B. eine Rolle oder ein Feld existiert, zeigt sich erst bei
 * der Auswertung ({@see Evaluator}).
 *
 * Die Schlüssel werden immer in derselben Reihenfolge erzeugt wie im Editor
 * (src/conditions/rules.js), damit gültiger Inhalt beim Speichern
 * byte-identisch bleibt.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Conditions;

use Cf65\Blocks\Dynamic\Binding;

/**
 * Reine Funktionen ohne WordPress-Zugriff.
 */
final class Rules {

	/** Name des Block-Attributs. */
	public const ATTRIBUTE = 'cf65Conditions';

	public const MODE_SHOW = 'show';
	public const MODE_HIDE = 'hide';

	public const RELATION_ALL = 'all';
	public const RELATION_ANY = 'any';

	public const TYPE_LOGIN     = 'login';
	public const TYPE_ROLE      = 'role';
	public const TYPE_USER      = 'user';
	public const TYPE_DATE      = 'date';
	public const TYPE_WEEKDAY   = 'weekday';
	public const TYPE_TIME      = 'time';
	public const TYPE_POST_TYPE = 'postType';
	public const TYPE_POST_ID   = 'postId';
	public const TYPE_TERM      = 'term';
	public const TYPE_AUTHOR    = 'author';
	public const TYPE_TEMPLATE  = 'template';
	public const TYPE_FIELD     = 'field';
	public const TYPE_CUSTOM    = 'custom';

	/** Bekannte Regeltypen. */
	public const TYPES = array(
		self::TYPE_LOGIN,
		self::TYPE_ROLE,
		self::TYPE_USER,
		self::TYPE_DATE,
		self::TYPE_WEEKDAY,
		self::TYPE_TIME,
		self::TYPE_POST_TYPE,
		self::TYPE_POST_ID,
		self::TYPE_TERM,
		self::TYPE_AUTHOR,
		self::TYPE_TEMPLATE,
		self::TYPE_FIELD,
		self::TYPE_CUSTOM,
	);

	/** Operatoren des Feldvergleichs. */
	public const OPERATORS = array( 'empty', 'notEmpty', 'eq', 'neq', 'contains', 'gt', 'lt', 'true', 'false' );

	/** Operatoren, die einen Vergleichswert brauchen. */
	public const OPERATORS_WITH_VALUE = array( 'eq', 'neq', 'contains', 'gt', 'lt' );

	/** Maximale Anzahl Regeln pro Block. */
	public const MAX_RULES = 20;

	/** Maximale Anzahl Einträge in einer Liste (Rollen, IDs …). */
	public const MAX_ITEMS = 100;

	/** Maximale Länge des Vergleichswerts (Bytes). */
	public const MAX_VALUE_BYTES = 200;

	private const TYPE_PATTERN     = '/^[a-z][A-Za-z]{0,31}$/D';
	private const SLUG_PATTERN     = '/^[a-z0-9_-]{1,64}$/D';
	private const CUSTOM_PATTERN   = '/^[a-z][a-z0-9_\/-]{0,63}$/D';
	private const TEMPLATE_PATTERN = '/^[A-Za-z0-9_][A-Za-z0-9_.\/-]{0,99}$/D';
	private const DATE_PATTERN     = '/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/D';
	private const TIME_PATTERN     = '/^([01]\d|2[0-3]):[0-5]\d$/D';

	/**
	 * Bereinigt das Attribut. Ungültige Regeln bekannter Typen werden
	 * entfernt; Regeln unbekannter Typen (z. B. aus einer neueren
	 * Plugin-Version) bleiben als `{type}` erhalten und blenden den Block bei
	 * der Auswertung aus ({@see Evaluator}).
	 *
	 * @param mixed $raw Rohwert.
	 * @return array{mode: string, relation: string, rules: list<array<string, mixed>>}|null Null = entfernen.
	 */
	public static function sanitize( mixed $raw ): ?array {
		if ( ! self::is_object( $raw ) ) {
			return null;
		}
		/** @var array<string, mixed> $raw */
		$rules = array();
		foreach ( \is_array( $raw['rules'] ?? null ) && \array_is_list( $raw['rules'] ) ? \array_slice( $raw['rules'], 0, self::MAX_RULES ) : array() as $entry ) {
			$rule = self::rule( $entry ) ?? self::unknown( $entry );
			if ( null !== $rule ) {
				$rules[] = $rule;
			}
		}
		if ( array() === $rules ) {
			return null;
		}
		return array(
			'mode'     => self::MODE_HIDE === ( $raw['mode'] ?? null ) ? self::MODE_HIDE : self::MODE_SHOW,
			'relation' => self::RELATION_ANY === ( $raw['relation'] ?? null ) ? self::RELATION_ANY : self::RELATION_ALL,
			'rules'    => $rules,
		);
	}

	/**
	 * Anzahl Regeln im Rohwert (begrenzt wie {@see self::sanitize()}).
	 *
	 * @param mixed $raw Rohwert.
	 */
	public static function count_raw( mixed $raw ): int {
		if ( ! self::is_object( $raw ) ) {
			return 0;
		}
		/** @var array<string, mixed> $raw */
		$rules = $raw['rules'] ?? null;
		return \is_array( $rules ) && \array_is_list( $rules ) ? \min( \count( $rules ), self::MAX_RULES ) : 0;
	}

	/**
	 * Bereinigt eine Regel eines bekannten Typs.
	 *
	 * @param mixed $raw Rohwert.
	 * @return array<string, mixed>|null Null = ungültig oder unbekannter Typ.
	 */
	public static function rule( mixed $raw ): ?array {
		if ( ! self::is_object( $raw ) ) {
			return null;
		}
		/** @var array<string, mixed> $raw */
		$type = $raw['type'] ?? null;
		return match ( $type ) {
			self::TYPE_LOGIN     => \in_array( $raw['state'] ?? null, array( 'in', 'out' ), true )
				? array(
					'type'  => $type,
					'state' => $raw['state'],
				)
				: null,
			self::TYPE_ROLE      => self::list_rule( $type, 'roles', self::strings( $raw['roles'] ?? null, self::SLUG_PATTERN ) ),
			self::TYPE_USER      => self::list_rule( $type, 'users', self::ids( $raw['users'] ?? null ) ),
			self::TYPE_DATE      => self::date_rule( $raw ),
			self::TYPE_WEEKDAY   => self::list_rule( $type, 'days', self::weekdays( $raw['days'] ?? null ) ),
			self::TYPE_TIME      => self::matches( self::TIME_PATTERN, $raw['from'] ?? null ) && self::matches( self::TIME_PATTERN, $raw['to'] ?? null ) && $raw['from'] !== $raw['to']
				? array(
					'type' => $type,
					'from' => $raw['from'],
					'to'   => $raw['to'],
				)
				: null,
			self::TYPE_POST_TYPE => self::list_rule( $type, 'postTypes', self::strings( $raw['postTypes'] ?? null, self::SLUG_PATTERN ) ),
			self::TYPE_POST_ID   => self::list_rule( $type, 'ids', self::ids( $raw['ids'] ?? null ) ),
			self::TYPE_TERM      => self::term_rule( $raw ),
			self::TYPE_AUTHOR    => self::list_rule( $type, 'authors', self::ids( $raw['authors'] ?? null ) ),
			self::TYPE_TEMPLATE  => self::list_rule( $type, 'templates', self::strings( $raw['templates'] ?? null, self::TEMPLATE_PATTERN, true ) ),
			self::TYPE_FIELD     => self::field_rule( $raw ),
			self::TYPE_CUSTOM    => self::matches( self::CUSTOM_PATTERN, $raw['id'] ?? null )
				? array(
					'type' => $type,
					'id'   => $raw['id'],
				)
				: null,
			default              => null,
		};
	}

	/**
	 * Ob eine Regel einen bekannten Typ hat.
	 *
	 * @param array<string, mixed> $rule Regel.
	 */
	public static function is_known( array $rule ): bool {
		return \in_array( $rule['type'] ?? null, self::TYPES, true );
	}

	/**
	 * Unbekannter Regeltyp: nur der Typ bleibt erhalten.
	 *
	 * @param mixed $raw Rohwert.
	 * @return array{type: string}|null
	 */
	private static function unknown( mixed $raw ): ?array {
		if ( ! self::is_object( $raw ) ) {
			return null;
		}
		/** @var array<string, mixed> $raw */
		$type = $raw['type'] ?? null;
		if ( ! self::matches( self::TYPE_PATTERN, $type ) || \in_array( $type, self::TYPES, true ) ) {
			return null;
		}
		/** @var string $type */
		return array( 'type' => $type );
	}

	/**
	 * Regel mit einer nicht leeren Liste.
	 *
	 * @param string           $type Typ.
	 * @param string           $key  Schlüssel der Liste.
	 * @param list<string|int> $items Bereinigte Liste.
	 * @return array<string, mixed>|null
	 */
	private static function list_rule( string $type, string $key, array $items ): ?array {
		return array() === $items ? null : array(
			'type' => $type,
			$key   => $items,
		);
	}

	/**
	 * Zeitraum: `from` und/oder `to` (lokale Zeit der Website).
	 *
	 * @param array<string, mixed> $raw Rohwert.
	 * @return array<string, mixed>|null
	 */
	private static function date_rule( array $raw ): ?array {
		$from = self::date( $raw['from'] ?? null );
		$to   = self::date( $raw['to'] ?? null );
		if ( null === $from && null === $to ) {
			return null;
		}
		if ( null !== $from && null !== $to && $from >= $to ) {
			return null;
		}
		$rule = array( 'type' => self::TYPE_DATE );
		if ( null !== $from ) {
			$rule['from'] = $from;
		}
		if ( null !== $to ) {
			$rule['to'] = $to;
		}
		return $rule;
	}

	/**
	 * Taxonomie-Begriffe.
	 *
	 * @param array<string, mixed> $raw Rohwert.
	 * @return array<string, mixed>|null
	 */
	private static function term_rule( array $raw ): ?array {
		$taxonomy = $raw['taxonomy'] ?? null;
		$terms    = self::ids( $raw['terms'] ?? null );
		if ( ! self::matches( self::SLUG_PATTERN, $taxonomy ) || array() === $terms ) {
			return null;
		}
		return array(
			'type'     => self::TYPE_TERM,
			'taxonomy' => $taxonomy,
			'terms'    => $terms,
		);
	}

	/**
	 * Feldvergleich: Bindung ({@see Binding}), Operator, ggf. Vergleichswert.
	 *
	 * @param array<string, mixed> $raw Rohwert.
	 * @return array<string, mixed>|null
	 */
	private static function field_rule( array $raw ): ?array {
		$binding  = Binding::from_array( $raw['field'] ?? null );
		$operator = $raw['operator'] ?? null;
		if ( null === $binding || ! \in_array( $operator, self::OPERATORS, true ) ) {
			return null;
		}
		$rule = array(
			'type'     => self::TYPE_FIELD,
			'field'    => $binding->to_array(),
			'operator' => $operator,
		);
		if ( \in_array( $operator, self::OPERATORS_WITH_VALUE, true ) ) {
			$value = $raw['value'] ?? '';
			if ( \is_int( $value ) || ( \is_float( $value ) && \is_finite( $value ) ) ) {
				$value = (string) $value;
			}
			if ( ! \is_string( $value ) || \strlen( $value ) > self::MAX_VALUE_BYTES || 1 === \preg_match( '/[\x00-\x1f\x7f]/', $value ) ) {
				return null;
			}
			$rule['value'] = $value;
		}
		return $rule;
	}

	/**
	 * Datum `YYYY-MM-DDTHH:MM` (gültiges Kalenderdatum).
	 *
	 * @param mixed $value Rohwert.
	 */
	private static function date( mixed $value ): ?string {
		if ( ! self::matches( self::DATE_PATTERN, $value ) ) {
			return null;
		}
		/** @var string $value */
		$parsed = \DateTimeImmutable::createFromFormat( '!Y-m-d\TH:i', $value, new \DateTimeZone( 'UTC' ) );
		return false !== $parsed && $parsed->format( 'Y-m-d\TH:i' ) === $value ? $value : null;
	}

	/**
	 * Eindeutige Strings nach Muster.
	 *
	 * @param mixed  $value   Rohwert.
	 * @param string $pattern Regex.
	 * @param bool   $paths   Pfade erlaubt (ohne `..`).
	 * @return list<string>
	 */
	private static function strings( mixed $value, string $pattern, bool $paths = false ): array {
		$list = array();
		foreach ( self::items( $value ) as $item ) {
			if ( ! self::matches( $pattern, $item ) || ( $paths && \str_contains( (string) $item, '..' ) ) ) {
				continue;
			}
			/** @var string $item */
			if ( ! \in_array( $item, $list, true ) ) {
				$list[] = $item;
			}
		}
		return $list;
	}

	/**
	 * Eindeutige positive IDs.
	 *
	 * @param mixed $value Rohwert.
	 * @return list<int>
	 */
	private static function ids( mixed $value ): array {
		$list = array();
		foreach ( self::items( $value ) as $item ) {
			if ( \is_int( $item ) && $item > 0 && ! \in_array( $item, $list, true ) ) {
				$list[] = $item;
			}
		}
		return $list;
	}

	/**
	 * Wochentage nach ISO-8601 (1 = Montag … 7 = Sonntag), sortiert.
	 *
	 * @param mixed $value Rohwert.
	 * @return list<int>
	 */
	private static function weekdays( mixed $value ): array {
		$list = \array_values( \array_filter( self::ids( $value ), static fn ( int $day ): bool => $day <= 7 ) );
		\sort( $list );
		return $list;
	}

	/**
	 * Einträge einer Liste (begrenzt).
	 *
	 * @param mixed $value Rohwert.
	 * @return list<mixed>
	 */
	private static function items( mixed $value ): array {
		return \is_array( $value ) && \array_is_list( $value ) ? \array_slice( $value, 0, self::MAX_ITEMS ) : array();
	}

	/**
	 * Assoziatives Array (JSON-Objekt).
	 *
	 * @param mixed $value Wert.
	 */
	private static function is_object( mixed $value ): bool {
		return \is_array( $value ) && array() !== $value && ! \array_is_list( $value );
	}

	/**
	 * @param string $pattern Regex.
	 * @param mixed  $value   Wert.
	 */
	private static function matches( string $pattern, mixed $value ): bool {
		return \is_string( $value ) && 1 === \preg_match( $pattern, $value );
	}
}
