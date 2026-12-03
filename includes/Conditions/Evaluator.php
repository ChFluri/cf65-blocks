<?php
/**
 * Wertet die Bedingungen eines Blocks aus (UMSETZPLAN Kap. 4.6 und 7.3).
 *
 * - Modus „Anzeigen wenn“ / „Ausblenden wenn“, Verknüpfung UND / ODER.
 * - Kann eine Regel nicht ausgewertet werden (unbekannter Typ, nicht
 *   registrierte eigene Bedingung, Fehler im Callback), wird der Block
 *   ausgeblendet – unabhängig vom Modus („fail closed“).
 * - Feldwerte werden über den Dynamic-Content-Resolver gelesen: dieselbe
 *   Objektprüfung und Feldfreigabe wie bei der Ausgabe.
 * - Zeitregeln gelten in der Zeitzone der Website.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Conditions;

use Cf65\Blocks\Dynamic\Binding;
use Cf65\Blocks\Dynamic\Formatter;
use Cf65\Blocks\Dynamic\Resolver;

/**
 * Auswertung (serverseitig, beim Rendern).
 */
final class Evaluator {

	/** Texte, die beim Operator „wahr/falsch“ als falsch gelten. */
	private const FALSY = array( '', '0', 'false', 'no', 'off', 'nein' );

	/**
	 * Konstruktor.
	 *
	 * @param Resolver          $resolver Feldwerte.
	 * @param ConditionRegistry $custom   Eigene Bedingungen.
	 * @param \Closure|null     $clock    Liefert die aktuelle Zeit
	 *                                    (Standard: current_datetime()).
	 */
	public function __construct(
		private readonly Resolver $resolver = new Resolver(),
		private readonly ConditionRegistry $custom = new ConditionRegistry(),
		private readonly ?\Closure $clock = null
	) {}

	/**
	 * Ob ein Block angezeigt wird.
	 *
	 * @param mixed                $raw     Attribut `cf65Conditions`.
	 * @param array<string, mixed> $context Kontext (`postId`, `postType`).
	 */
	public function visible( mixed $raw, array $context ): bool {
		$conditions = Rules::sanitize( $raw );
		// Inhalt, der nicht über den AttributeGuard gespeichert wurde (Import,
		// Datenbank): verworfene Regeln dürfen den Block nicht freigeben.
		if ( Rules::count_raw( $raw ) > ( null === $conditions ? 0 : \count( $conditions['rules'] ) ) ) {
			return false;
		}
		if ( null === $conditions ) {
			return true;
		}

		$any     = Rules::RELATION_ANY === $conditions['relation'];
		$matched = ! $any;
		foreach ( $conditions['rules'] as $rule ) {
			$result = $this->rule( $rule, $context );
			if ( null === $result ) {
				return false;
			}
			if ( $any && $result ) {
				$matched = true;
			} elseif ( ! $any && ! $result ) {
				$matched = false;
			}
		}
		return Rules::MODE_HIDE === $conditions['mode'] ? ! $matched : $matched;
	}

	/**
	 * Wertet eine (bereinigte) Regel aus.
	 *
	 * @param array<string, mixed> $rule    Regel.
	 * @param array<string, mixed> $context Kontext.
	 * @return bool|null Null = nicht auswertbar.
	 */
	public function rule( array $rule, array $context ): ?bool {
		$post_id = self::post_id( $context );

		return match ( $rule['type'] ?? null ) {
			Rules::TYPE_LOGIN     => ( 'in' === ( $rule['state'] ?? null ) ) === \is_user_logged_in(),
			Rules::TYPE_ROLE      => self::has_role( self::strings( $rule['roles'] ?? null ) ),
			Rules::TYPE_USER      => \in_array( \get_current_user_id(), self::ints( $rule['users'] ?? null ), true ),
			Rules::TYPE_DATE      => $this->in_range( $rule ),
			Rules::TYPE_WEEKDAY   => \in_array( (int) $this->now()->format( 'N' ), self::ints( $rule['days'] ?? null ), true ),
			Rules::TYPE_TIME      => $this->in_time( (string) ( $rule['from'] ?? '' ), (string) ( $rule['to'] ?? '' ) ),
			Rules::TYPE_POST_TYPE => $post_id > 0 && \in_array( \get_post_type( $post_id ), self::strings( $rule['postTypes'] ?? null ), true ),
			Rules::TYPE_POST_ID   => $post_id > 0 && \in_array( $post_id, self::ints( $rule['ids'] ?? null ), true ),
			Rules::TYPE_TERM      => $post_id > 0 && self::has_term( $post_id, (string) ( $rule['taxonomy'] ?? '' ), self::ints( $rule['terms'] ?? null ) ),
			Rules::TYPE_AUTHOR    => $post_id > 0 && \in_array( (int) \get_post_field( 'post_author', $post_id ), self::ints( $rule['authors'] ?? null ), true ),
			Rules::TYPE_TEMPLATE  => $post_id > 0 && \in_array( self::template( $post_id ), self::strings( $rule['templates'] ?? null ), true ),
			Rules::TYPE_FIELD     => $this->field( $rule, $context ),
			Rules::TYPE_CUSTOM    => $this->custom->evaluate( (string) ( $rule['id'] ?? '' ), $context + array( 'postId' => $post_id ) ),
			default               => null,
		};
	}

	/**
	 * Vergleicht einen Feldwert.
	 *
	 * Der Wert kommt als Text vom Resolver (null = leer, auch wenn das Feld
	 * nicht gelesen werden darf). `raw` bittet den Provider um den
	 * unformatierten Wert (z. B. ACF: `1`/`0` statt „Ja“/„Nein“, Datum `Ymd`).
	 *
	 * @param array<string, mixed> $rule    Regel.
	 * @param array<string, mixed> $context Kontext.
	 */
	private function field( array $rule, array $context ): ?bool {
		$data = \is_array( $rule['field'] ?? null ) ? $rule['field'] : array();
		$args = \is_array( $data['args'] ?? null ) ? $data['args'] : array();

		$data['args'] = array( 'raw' => true ) + $args;
		$binding      = Binding::from_array( $data );
		if ( null === $binding ) {
			return null;
		}
		$value    = $this->resolver->resolve( $binding, $context, Formatter::KIND_TEXT );
		$text     = \is_string( $value ) ? \trim( $value ) : '';
		$expected = \trim( (string) ( $rule['value'] ?? '' ) );
		$order    = self::compare( $text, $expected );

		return match ( $rule['operator'] ?? null ) {
			'empty'    => '' === $text,
			'notEmpty' => '' !== $text,
			'eq'       => 0 === $order,
			'neq'      => 0 !== $order,
			'contains' => '' !== $expected && false !== \mb_stripos( $text, $expected ),
			'gt'       => '' !== $text && $order > 0,
			'lt'       => '' !== $text && $order < 0,
			'true'     => ! self::is_falsy( $text ),
			'false'    => self::is_falsy( $text ),
			default    => null,
		};
	}

	/**
	 * Vergleich: numerisch, wenn beide Werte Zahlen sind, sonst als Text.
	 *
	 * @param string $a Wert.
	 * @param string $b Vergleichswert.
	 */
	private static function compare( string $a, string $b ): int {
		$a_number = self::number( $a );
		$b_number = self::number( $b );
		if ( null !== $a_number && null !== $b_number ) {
			return $a_number <=> $b_number;
		}
		return \strcmp( $a, $b ) <=> 0;
	}

	/**
	 * Zahl aus Text (Dezimalkomma erlaubt).
	 *
	 * @param string $value Text.
	 */
	private static function number( string $value ): ?float {
		$value = \str_replace( ',', '.', $value );
		return 1 === \preg_match( '/^-?\d+(\.\d+)?$/D', $value ) ? (float) $value : null;
	}

	/**
	 * @param string $text Text.
	 */
	private static function is_falsy( string $text ): bool {
		$lower = \mb_strtolower( $text );
		return \in_array( $lower, self::FALSY, true ) || \mb_strtolower( \__( 'Nein', 'cf65-blocks' ) ) === $lower;
	}

	/**
	 * Zeitraum (von und/oder bis, lokale Zeit; `bis` exklusiv).
	 *
	 * @param array<string, mixed> $rule Regel.
	 */
	private function in_range( array $rule ): bool {
		$now  = $this->now()->format( 'Y-m-d\TH:i' );
		$from = $rule['from'] ?? null;
		$to   = $rule['to'] ?? null;
		if ( \is_string( $from ) && $now < $from ) {
			return false;
		}
		return ! ( \is_string( $to ) && $now >= $to );
	}

	/**
	 * Tägliches Zeitfenster `von`–`bis` (`bis` exklusiv), auch über Mitternacht.
	 *
	 * @param string $from HH:MM.
	 * @param string $to   HH:MM.
	 */
	private function in_time( string $from, string $to ): bool {
		$now = $this->now()->format( 'H:i' );
		return $from < $to
			? $now >= $from && $now < $to
			: $now >= $from || $now < $to;
	}

	/**
	 * Aktuelle Zeit in der Zeitzone der Website.
	 */
	private function now(): \DateTimeImmutable {
		if ( null !== $this->clock ) {
			$now = ( $this->clock )();
			if ( $now instanceof \DateTimeImmutable ) {
				return $now;
			}
		}
		return \current_datetime();
	}

	/**
	 * Hat der Benutzer eine der Rollen?
	 *
	 * @param array<int, string> $roles Rollen.
	 */
	private static function has_role( array $roles ): bool {
		if ( ! \is_user_logged_in() ) {
			return false;
		}
		$user = \wp_get_current_user();
		return array() !== \array_intersect( $roles, \is_array( $user->roles ) ? $user->roles : array() );
	}

	/**
	 * Hat der Beitrag einen der Begriffe?
	 *
	 * @param int             $post_id  Beitrag.
	 * @param string          $taxonomy Taxonomie.
	 * @param array<int, int> $terms    Begriff-IDs.
	 */
	private static function has_term( int $post_id, string $taxonomy, array $terms ): bool {
		return '' !== $taxonomy && \taxonomy_exists( $taxonomy ) && \has_term( $terms, $taxonomy, $post_id );
	}

	/**
	 * Seitentemplate des Beitrags (`default` ohne eigenes Template).
	 *
	 * @param int $post_id Beitrag.
	 */
	private static function template( int $post_id ): string {
		$slug = \get_page_template_slug( $post_id );
		return \is_string( $slug ) && '' !== $slug ? $slug : 'default';
	}

	/**
	 * Beitrag aus dem Kontext (Query Loop), sonst der aktuelle Beitrag.
	 *
	 * @param array<string, mixed> $context Kontext.
	 */
	private static function post_id( array $context ): int {
		$id = $context['postId'] ?? null;
		if ( \is_int( $id ) && $id > 0 ) {
			return $id;
		}
		$id = \get_the_ID();
		return \is_int( $id ) && $id > 0 ? $id : 0;
	}

	/**
	 * @param mixed $value Liste.
	 * @return list<string>
	 */
	private static function strings( mixed $value ): array {
		return \is_array( $value ) ? \array_values( \array_filter( $value, 'is_string' ) ) : array();
	}

	/**
	 * @param mixed $value Liste.
	 * @return list<int>
	 */
	private static function ints( mixed $value ): array {
		return \is_array( $value ) ? \array_values( \array_filter( $value, 'is_int' ) ) : array();
	}
}
