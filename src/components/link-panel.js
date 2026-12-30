/**
 * Gemeinsames Panel „Link“ (Tab Layout): Adresse mit Suche nach Inhalten,
 * dynamischer Wert, neuer Tab.
 */
import { URLInput } from '@wordpress/block-editor';
import {
	Notice,
	PanelBody,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import { withBinding } from '../dynamic/binding';
import DynamicControl from '../dynamic/dynamic-control';
import { sanitizeUrl } from '../security/sanitize';

/**
 * @param {Object}                 props
 * @param {Object}                 props.attributes       Attribute.
 * @param {(next: Object) => void} props.setAttributes    Setzt Attribute.
 * @param {string}                 [props.postType]       Post-Typ aus dem Block-Kontext.
 * @param {string}                 [props.urlAttribute]   Attribut der Adresse (auch Schlüssel der Bindung).
 * @param {string}                 [props.tabAttribute]   Attribut für „In neuem Tab öffnen“.
 * @param {string}                 [props.labelAttribute] Attribut der Beschriftung für Screenreader; ohne = kein Feld.
 * @param {string}                 [props.help]           Hinweis unter der Adresse.
 * @param {string}                 [props.warning]        Warnung, solange ein Link gesetzt ist.
 * @return {Element} Panel.
 */
export default function LinkPanel( {
	attributes,
	setAttributes,
	postType,
	urlAttribute = 'linkUrl',
	tabAttribute = 'linkNewTab',
	labelAttribute,
	help,
	warning,
} ) {
	const url = attributes[ urlAttribute ];
	const binding = attributes.dynamic?.[ urlAttribute ];
	const isInvalid = Boolean( url ) && sanitizeUrl( url ) === null;
	const isLinked = Boolean( url || binding );

	return (
		<PanelBody title={ __( 'Link', 'cf65-blocks' ) }>
			<div className="cf65-link-control">
				<URLInput
					__nextHasNoMarginBottom
					isFullWidth
					label={
						binding
							? __( 'Fallback-URL', 'cf65-blocks' )
							: __( 'URL', 'cf65-blocks' )
					}
					placeholder={ __(
						'Adresse einfügen oder Seite suchen',
						'cf65-blocks'
					) }
					value={ url ?? '' }
					onChange={ ( next ) =>
						setAttributes( {
							[ urlAttribute ]: next ? next : undefined,
						} )
					}
				/>
				{ ( isInvalid || help ) && (
					<p className="cf65-link-control__help">
						{ isInvalid
							? __(
									'Ungültige oder nicht erlaubte URL – der Link wird nicht ausgegeben.',
									'cf65-blocks'
								)
							: help }
					</p>
				) }
			</div>
			<DynamicControl
				kind="link"
				binding={ binding }
				postType={ postType }
				onChange={ ( next ) =>
					setAttributes( {
						dynamic: withBinding(
							attributes.dynamic,
							urlAttribute,
							next
						),
					} )
				}
			/>
			<ToggleControl
				__nextHasNoMarginBottom
				label={ __( 'In neuem Tab öffnen', 'cf65-blocks' ) }
				checked={ Boolean( attributes[ tabAttribute ] ) }
				onChange={ ( next ) =>
					setAttributes( { [ tabAttribute ]: next } )
				}
			/>
			{ labelAttribute && isLinked && (
				<TextControl
					__nextHasNoMarginBottom
					__next40pxDefaultSize
					label={ __(
						'Beschriftung für Screenreader',
						'cf65-blocks'
					) }
					help={ __(
						'Beschreibt das Ziel, z. B. „Zum Kontaktformular“. Pflicht für Barrierefreiheit.',
						'cf65-blocks'
					) }
					value={ attributes[ labelAttribute ] ?? '' }
					onChange={ ( next ) =>
						setAttributes( { [ labelAttribute ]: next } )
					}
				/>
			) }
			{ isLinked && warning && (
				<Notice status="warning" isDismissible={ false }>
					{ warning }
				</Notice>
			) }
		</PanelBody>
	);
}
