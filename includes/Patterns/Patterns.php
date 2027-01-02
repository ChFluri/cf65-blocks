<?php
/**
 * Block-Patterns (UMSETZPLAN E22).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Patterns;

/**
 * Registriert die mitgelieferten Abschnitte als Block-Patterns.
 *
 * Das Markup liegt in `patterns/<slug>.html` und wird aus
 * src/patterns/definitions.js erzeugt (`npm run patterns`). Liegt für die
 * Sprache der Website `patterns/<locale>/<slug>.html` vor, wird diese
 * Datei verwendet.
 *
 * Filter `cf65_blocks/patterns`: Liste der Slugs, die registriert werden
 * (z. B. leeres Array, um alle abzuschalten).
 */
final class Patterns {

	/** Pattern-Kategorie (wie die Block-Kategorie). */
	public const CATEGORY = 'cf65-blocks';

	/** Präfix der Pattern-Namen. */
	public const PREFIX = 'cf65-blocks/';

	/** Platzhalter in den Dateien für die Adresse der Beispielbilder (siehe src/patterns/all-blocks.js). */
	public const ASSETS = 'https://cf65-blocks.invalid/example/';

	/**
	 * @param string $dir    Verzeichnis mit den Pattern-Dateien.
	 * @param string $assets Adresse der Beispielbilder, mit Schrägstrich am Ende.
	 */
	public function __construct( private readonly string $dir, private readonly string $assets = self::ASSETS ) {}

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_action( 'init', array( $this, 'register' ) );
	}

	/**
	 * Titel, Beschreibung und Suchbegriffe pro Pattern.
	 *
	 * @return array<string, array{title: string, description: string, keywords: list<string>}>
	 */
	public static function definitions(): array {
		return array(
			'all-blocks'     => array(
				'title'       => \__( 'Beispielseite mit allen Blöcken', 'cf65-blocks' ),
				'description' => \__( 'Ganze Seite zum Ausprobieren: jeder Block einmal, nach Themen geordnet.', 'cf65-blocks' ),
				'keywords'    => array( \__( 'Beispiel', 'cf65-blocks' ), \__( 'Übersicht', 'cf65-blocks' ), 'demo' ),
			),
			'hero'           => array(
				'title'       => \__( 'Hero mit Überschrift und Button', 'cf65-blocks' ),
				'description' => \__( 'Grosser Einstieg über die ganze Breite mit Untertitel, Überschrift, Text und Button.', 'cf65-blocks' ),
				'keywords'    => array( \__( 'Einstieg', 'cf65-blocks' ), \__( 'Titel', 'cf65-blocks' ), 'hero' ),
			),
			'features'       => array(
				'title'       => \__( 'Leistungen mit Icons', 'cf65-blocks' ),
				'description' => \__( 'Drei Icon-Boxen mit Überschrift über dem Abschnitt.', 'cf65-blocks' ),
				'keywords'    => array( \__( 'Leistungen', 'cf65-blocks' ), \__( 'Vorteile', 'cf65-blocks' ), 'features' ),
			),
			'feature-split'  => array(
				'title'       => \__( 'Merkmal mit Liste', 'cf65-blocks' ),
				'description' => \__( 'Zweispaltig: Text mit Aufzählung und Button, daneben ein grosses Icon.', 'cf65-blocks' ),
				'keywords'    => array( \__( 'Merkmal', 'cf65-blocks' ), \__( 'Zweispaltig', 'cf65-blocks' ) ),
			),
			'call-to-action' => array(
				'title'       => \__( 'Handlungsaufforderung', 'cf65-blocks' ),
				'description' => \__( 'Farbige Box mit Überschrift, Text und Button in einer Zeile.', 'cf65-blocks' ),
				'keywords'    => array( 'CTA', \__( 'Kontakt', 'cf65-blocks' ), \__( 'Button', 'cf65-blocks' ) ),
			),
			'team'           => array(
				'title'       => \__( 'Team', 'cf65-blocks' ),
				'description' => \__( 'Drei Teammitglieder mit Foto, Funktion, Text und Profil-Links.', 'cf65-blocks' ),
				'keywords'    => array( \__( 'Team', 'cf65-blocks' ), \__( 'Mitarbeitende', 'cf65-blocks' ), \__( 'Personen', 'cf65-blocks' ) ),
			),
			'pricing'        => array(
				'title'       => \__( 'Preise', 'cf65-blocks' ),
				'description' => \__( 'Drei Preisboxen, die mittlere hervorgehoben.', 'cf65-blocks' ),
				'keywords'    => array( \__( 'Preise', 'cf65-blocks' ), \__( 'Pakete', 'cf65-blocks' ), \__( 'Abo', 'cf65-blocks' ) ),
			),
			'faq'            => array(
				'title'       => \__( 'Häufige Fragen', 'cf65-blocks' ),
				'description' => \__( 'Akkordeon mit vier Fragen und Antworten.', 'cf65-blocks' ),
				'keywords'    => array( 'FAQ', \__( 'Fragen', 'cf65-blocks' ), \__( 'Akkordeon', 'cf65-blocks' ) ),
			),
			'testimonials'   => array(
				'title'       => \__( 'Kundenstimmen', 'cf65-blocks' ),
				'description' => \__( 'Drei Zitate mit Name und Funktion.', 'cf65-blocks' ),
				'keywords'    => array( \__( 'Zitate', 'cf65-blocks' ), \__( 'Referenzen', 'cf65-blocks' ), \__( 'Bewertungen', 'cf65-blocks' ) ),
			),
			'numbers'        => array(
				'title'       => \__( 'Zahlen und Fakten', 'cf65-blocks' ),
				'description' => \__( 'Vier hochzählende Kennzahlen auf leicht getöntem Hintergrund.', 'cf65-blocks' ),
				'keywords'    => array( \__( 'Zahlen', 'cf65-blocks' ), \__( 'Statistik', 'cf65-blocks' ), \__( 'Kennzahlen', 'cf65-blocks' ) ),
			),
			'process'        => array(
				'title'       => \__( 'Ablauf in Schritten', 'cf65-blocks' ),
				'description' => \__( 'Zeitstrahl mit vier Schritten.', 'cf65-blocks' ),
				'keywords'    => array( \__( 'Ablauf', 'cf65-blocks' ), \__( 'Prozess', 'cf65-blocks' ), \__( 'Zeitstrahl', 'cf65-blocks' ) ),
			),
			'contact'        => array(
				'title'       => \__( 'Kontakt', 'cf65-blocks' ),
				'description' => \__( 'Zweispaltig: Einleitung mit Social-Links, daneben Telefon, E-Mail, Adresse und Öffnungszeiten.', 'cf65-blocks' ),
				'keywords'    => array( \__( 'Kontakt', 'cf65-blocks' ), \__( 'Adresse', 'cf65-blocks' ), \__( 'Öffnungszeiten', 'cf65-blocks' ) ),
			),
			'blog'           => array(
				'title'       => \__( 'Neueste Beiträge', 'cf65-blocks' ),
				'description' => \__( 'Überschrift und die drei neuesten Beiträge als Karten.', 'cf65-blocks' ),
				'keywords'    => array( \__( 'Blog', 'cf65-blocks' ), \__( 'Beiträge', 'cf65-blocks' ), \__( 'News', 'cf65-blocks' ) ),
			),
		);
	}

	/**
	 * `init`: Kategorie und Patterns registrieren.
	 */
	public function register(): void {
		if ( ! \function_exists( 'register_block_pattern' ) ) {
			return;
		}

		$definitions = self::definitions();
		$enabled     = \apply_filters( 'cf65_blocks/patterns', \array_keys( $definitions ) );
		$enabled     = \is_array( $enabled ) ? $enabled : array();
		$registered  = false;

		foreach ( $definitions as $slug => $definition ) {
			if ( ! \in_array( $slug, $enabled, true ) ) {
				continue;
			}
			$content = $this->content( $slug );
			if ( null === $content ) {
				continue;
			}
			if ( ! $registered ) {
				\register_block_pattern_category(
					self::CATEGORY,
					array(
						'label'       => \__( 'cf65 Blocks', 'cf65-blocks' ),
						'description' => \__( 'Abschnitte aus cf65-Blöcken.', 'cf65-blocks' ),
					)
				);
				$registered = true;
			}
			\register_block_pattern(
				self::PREFIX . $slug,
				array(
					'title'         => $definition['title'],
					'description'   => $definition['description'],
					'keywords'      => $definition['keywords'],
					'categories'    => array( self::CATEGORY ),
					'viewportWidth' => 1200,
					'content'       => $content,
				)
			);
		}
	}

	/**
	 * Markup eines Patterns, bevorzugt in der Sprache der Website.
	 *
	 * @param string $slug Slug aus definitions().
	 */
	public function content( string $slug ): ?string {
		if ( 1 !== \preg_match( '/^[a-z0-9-]+$/D', $slug ) ) {
			return null;
		}
		$locale = \get_locale();
		$files  = array( $this->dir . '/' . $slug . '.html' );
		if ( 1 === \preg_match( '/^[A-Za-z_]+$/D', $locale ) ) {
			\array_unshift( $files, $this->dir . '/' . $locale . '/' . $slug . '.html' );
		}
		foreach ( $files as $file ) {
			if ( \is_readable( $file ) ) {
				$content = (string) \file_get_contents( $file ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- lokale Plugin-Datei.
				return '' === \trim( $content ) ? null : \str_replace( self::ASSETS, $this->assets, $content );
			}
		}
		return null;
	}
}
