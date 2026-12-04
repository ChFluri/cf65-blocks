<?php
/**
 * Plugin Name: cf65 Testdaten
 * Description: Felder für Entwicklung und E2E-Tests (nur wp-env, nicht im Release-ZIP).
 *
 * - ACF-Feldgruppe „cf65 Test“ für Beiträge, über REST schreibbar (`acf`)
 * - Pods: Beiträge erweitert um Felder `cf65p_*`, über REST schreibbar
 *   (`cf65p_intern` nur für Admins)
 * - Post-Meta `cf65_untertitel` (öffentlich) und `_cf65_geheim` (geschützt)
 * - Kategorien: Term-Meta `cf65_farbe`, ACF-Feld `cf65_term_text`, Pods-Feld
 *   `cf65pt_text`, alle über REST schreibbar
 * - Eigene Bedingungen `cf65-test/immer` und `cf65-test/nie`
 *
 * @package Cf65\Blocks\Tests
 */

declare( strict_types = 1 );

add_action(
	'init',
	static function (): void {
		register_post_meta(
			'post',
			'cf65_untertitel',
			array(
				'type'         => 'string',
				'single'       => true,
				'show_in_rest' => true,
				'description'  => 'Untertitel (Test)',
			)
		);
		register_term_meta(
			'category',
			'cf65_farbe',
			array(
				'type'         => 'string',
				'single'       => true,
				'show_in_rest' => true,
				'description'  => 'Farbe (Test)',
			)
		);
		register_post_meta(
			'post',
			'_cf65_geheim',
			array(
				'type'          => 'string',
				'single'        => true,
				'show_in_rest'  => true,
				'auth_callback' => static fn (): bool => current_user_can( 'edit_posts' ),
			)
		);
	}
);

add_action(
	'acf/include_fields',
	static function (): void {
		if ( ! function_exists( 'acf_add_local_field_group' ) ) {
			return;
		}
		$field = static fn ( string $name, string $label, string $type, array $extra = array() ): array => array(
			'key'   => 'field_cf65_' . $name,
			'name'  => $name,
			'label' => $label,
			'type'  => $type,
		) + $extra;

		acf_add_local_field_group(
			array(
				'key'          => 'group_cf65_test',
				'title'        => 'cf65 Test',
				'show_in_rest' => 1,
				'fields'       => array(
					$field( 'cf65_text', 'Text', 'text' ),
					$field( 'cf65_zahl', 'Zahl', 'number' ),
					$field( 'cf65_datum', 'Datum', 'date_picker', array( 'return_format' => 'd.m.Y' ) ),
					$field( 'cf65_webseite', 'Webseite', 'url' ),
					$field(
						'cf65_link',
						'Link',
						'link',
						array( 'return_format' => 'array' )
					),
					$field(
						'cf65_bild',
						'Bild',
						'image',
						array( 'return_format' => 'id' )
					),
					$field(
						'cf65_verwandt',
						'Verwandte Beiträge',
						'relationship',
						array(
							'post_type'     => array( 'post' ),
							'return_format' => 'id',
						)
					),
					$field(
						'cf65_aktiv',
						'Aktiv',
						'true_false'
					),
				),
				'location'     => array(
					array(
						array(
							'param'    => 'post_type',
							'operator' => '==',
							'value'    => 'post',
						),
					),
				),
			)
		);
	}
);

// Pods: Beiträge um eine Feldgruppe erweitern, über REST schreibbar.
add_action(
	'init',
	static function (): void {
		if ( ! function_exists( 'pods_register_type' ) ) {
			return;
		}
		$field = static fn ( string $name, string $label, string $type, array $extra = array() ): array => array(
			'name'  => $name,
			'label' => $label,
			'type'  => $type,
		) + $extra;

		pods_register_type(
			'post_type',
			'post',
			array(
				'label'       => 'Beiträge',
				'storage'     => 'meta',
				'rest_enable' => 1,
				'read_all'    => 1,
				'write_all'   => 1,
				'groups'      => array(
					array(
						'name'   => 'cf65_pods',
						'label'  => 'cf65 Pods',
						'fields' => array(
							$field( 'cf65p_text', 'Pods-Text', 'text' ),
							$field( 'cf65p_zahl', 'Pods-Zahl', 'number' ),
							$field( 'cf65p_aktiv', 'Pods-Aktiv', 'boolean' ),
							$field( 'cf65p_webseite', 'Pods-Webseite', 'website' ),
							$field(
								'cf65p_bild',
								'Pods-Bild',
								'file',
								array(
									'file_format_type' => 'single',
									'file_type'        => 'images',
								)
							),
							$field(
								'cf65p_verwandt',
								'Pods-Verwandt',
								'pick',
								array(
									'pick_object'      => 'post_type',
									'pick_val'         => 'post',
									'pick_format_type' => 'multi',
								)
							),
							$field( 'cf65p_intern', 'Pods-Intern', 'text', array( 'admin_only' => 1 ) ),
						),
					),
				),
			)
		);
	},
	5
);

// Kategorien: ACF-Feldgruppe und Pods-Erweiterung.
add_action(
	'acf/include_fields',
	static function (): void {
		if ( ! function_exists( 'acf_add_local_field_group' ) ) {
			return;
		}
		acf_add_local_field_group(
			array(
				'key'          => 'group_cf65_term',
				'title'        => 'cf65 Kategorie',
				'show_in_rest' => 1,
				'fields'       => array(
					array(
						'key'   => 'field_cf65_term_text',
						'name'  => 'cf65_term_text',
						'label' => 'Kategorie-Text',
						'type'  => 'text',
					),
				),
				'location'     => array(
					array(
						array(
							'param'    => 'taxonomy',
							'operator' => '==',
							'value'    => 'category',
						),
					),
				),
			)
		);
	}
);

add_action(
	'init',
	static function (): void {
		if ( ! function_exists( 'pods_register_type' ) ) {
			return;
		}
		pods_register_type(
			'taxonomy',
			'category',
			array(
				'label'       => 'Kategorien',
				'storage'     => 'meta',
				'rest_enable' => 1,
				'read_all'    => 1,
				'write_all'   => 1,
				'groups'      => array(
					array(
						'name'   => 'cf65_pods_term',
						'label'  => 'cf65 Pods Kategorie',
						'fields' => array(
							array(
								'name'  => 'cf65pt_text',
								'label' => 'Pods-Kategorie-Text',
								'type'  => 'text',
							),
						),
					),
				),
			)
		);
	},
	5
);

// Eigene Bedingungen für Conditional Display (E2E).
add_action(
	'cf65_blocks/conditions/register',
	static function ( $conditions ): void {
		$conditions->register( 'cf65-test/immer', 'Test: immer', static fn (): bool => true );
		$conditions->register( 'cf65-test/nie', 'Test: nie', static fn (): bool => false );
	}
);
