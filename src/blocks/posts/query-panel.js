/**
 * Inspector: Abfrage (Inhaltstyp, Filter, Sortierung, Anzahl, Seitenzahlen).
 *
 * Inhaltstypen, Taxonomien, Begriffe und Autoren kommen aus core-data,
 * sortierbare Felder (ACF, Pods, registrierte Meta-Felder) aus der Route
 * `cf65-blocks/v1/posts/sort-fields`.
 */
import apiFetch from '@wordpress/api-fetch';
import {
	FormTokenField,
	PanelBody,
	RangeControl,
	SelectControl,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import { store as coreStore } from '@wordpress/core-data';
import { useSelect } from '@wordpress/data';
import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { addQueryArgs } from '@wordpress/url';

import { formatIds, parseIds, setTaxTerms } from './query';

const ORDER_BY = [
	{ label: __( 'Datum', 'cf65-blocks' ), value: 'date' },
	{ label: __( 'Zuletzt geändert', 'cf65-blocks' ), value: 'modified' },
	{ label: __( 'Titel', 'cf65-blocks' ), value: 'title' },
	{ label: __( 'Reihenfolge (Seiten)', 'cf65-blocks' ), value: 'menu_order' },
	{ label: __( 'Anzahl Kommentare', 'cf65-blocks' ), value: 'comment_count' },
	{ label: __( 'Zufällig', 'cf65-blocks' ), value: 'rand' },
	{ label: __( 'Feld (ACF, Pods, Meta)', 'cf65-blocks' ), value: 'meta' },
];

const QUERY = { per_page: 100, context: 'view' };

/**
 * Begriffe einer Taxonomie als Token-Feld.
 *
 * @param {Object}                props
 * @param {Object}                props.taxonomy Taxonomie (REST).
 * @param {number[]}              props.value    Gewählte IDs.
 * @param {(ids: number[])=>void} props.onChange Setter.
 * @return {Element} Feld.
 */
function TermsField( { taxonomy, value, onChange } ) {
	const terms = useSelect(
		( select ) =>
			select( coreStore ).getEntityRecords(
				'taxonomy',
				taxonomy.slug,
				QUERY
			) ?? [],
		[ taxonomy.slug ]
	);
	const byId = new Map( terms.map( ( term ) => [ term.id, term.name ] ) );
	const byName = new Map( terms.map( ( term ) => [ term.name, term.id ] ) );

	return (
		<FormTokenField
			__nextHasNoMarginBottom
			__next40pxDefaultSize
			label={ taxonomy.name }
			value={ value.map( ( id ) => byId.get( id ) ?? String( id ) ) }
			suggestions={ terms.map( ( term ) => term.name ) }
			__experimentalExpandOnFocus
			onChange={ ( tokens ) =>
				onChange(
					tokens
						.map( ( token ) =>
							byName.get(
								typeof token === 'string' ? token : token.value
							)
						)
						.filter( ( id ) => Number.isInteger( id ) )
				)
			}
		/>
	);
}

/**
 * Eingabefeld für IDs (wird beim Verlassen übernommen).
 *
 * @param {Object}                props
 * @param {string}                props.label    Beschriftung.
 * @param {string}                props.help     Hilfe.
 * @param {unknown}               props.value    IDs.
 * @param {(ids: number[])=>void} props.onChange Setter.
 * @return {Element} Feld.
 */
function IdsField( { label, help, value, onChange } ) {
	const [ text, setText ] = useState( formatIds( value ) );
	useEffect( () => setText( formatIds( value ) ), [ value ] );

	return (
		<TextControl
			__nextHasNoMarginBottom
			__next40pxDefaultSize
			label={ label }
			help={ help }
			value={ text }
			onChange={ setText }
			onBlur={ () => {
				const ids = parseIds( text );
				onChange( ids.length ? ids : undefined );
			} }
		/>
	);
}

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panels.
 */
export default function QueryPanel( { attributes, setAttributes } ) {
	const postType = attributes.postType || 'post';
	const taxQuery =
		attributes.taxQuery && typeof attributes.taxQuery === 'object'
			? attributes.taxQuery
			: {};

	const { postTypes, taxonomies, authors } = useSelect(
		( select ) => {
			const core = select( coreStore );
			return {
				postTypes: (
					core.getPostTypes( { per_page: -1 } ) ?? []
				).filter(
					( type ) => type.viewable && type.slug !== 'attachment'
				),
				taxonomies: (
					core.getTaxonomies( { type: postType, per_page: -1 } ) ?? []
				).filter(
					( taxonomy ) =>
						taxonomy.visibility?.publicly_queryable !== false
				),
				authors:
					core.getUsers( {
						who: 'authors',
						per_page: 100,
						_fields: 'id,name',
					} ) ?? [],
			};
		},
		[ postType ]
	);

	const [ sortFields, setSortFields ] = useState( [] );
	useEffect( () => {
		let active = true;
		apiFetch( {
			path: addQueryArgs( '/cf65-blocks/v1/posts/sort-fields', {
				postType,
			} ),
		} )
			.then( ( list ) => active && setSortFields( list ) )
			.catch( () => active && setSortFields( [] ) );
		return () => {
			active = false;
		};
	}, [ postType ] );

	const authorById = new Map(
		authors.map( ( user ) => [ user.id, user.name ] )
	);
	const authorByName = new Map(
		authors.map( ( user ) => [ user.name, user.id ] )
	);
	const selectedAuthors = Array.isArray( attributes.authors )
		? attributes.authors
		: [];
	const inherit = attributes.inheritQuery === true;

	return (
		<>
			<PanelBody title={ __( 'Abfrage', 'cf65-blocks' ) }>
				<ToggleControl
					__nextHasNoMarginBottom
					label={ __(
						'Beiträge des aktuellen Archivs',
						'cf65-blocks'
					) }
					help={
						inherit
							? __(
									'Auf Archivseiten (Kategorie, Schlagwort, Autor, Datum, Blog, Suche) zeigt der Block die Beiträge des Archivs; Anzahl und Reihenfolge bestimmt WordPress bzw. das Theme. Für die Vorschau und ausserhalb von Archiven gelten Inhaltstyp und Anzahl unten.',
									'cf65-blocks'
								)
							: __(
									'Für Archiv-Vorlagen, z. B. einen Blocksy Content Block vom Typ „Archive“.',
									'cf65-blocks'
								)
					}
					checked={ inherit }
					onChange={ ( next ) =>
						setAttributes( { inheritQuery: next } )
					}
				/>
				<SelectControl
					__nextHasNoMarginBottom
					__next40pxDefaultSize
					label={ __( 'Inhaltstyp', 'cf65-blocks' ) }
					value={ postType }
					options={ ( postTypes.length
						? postTypes
						: [ { slug: postType, name: postType } ]
					).map( ( type ) => ( {
						label: type.name,
						value: type.slug,
					} ) ) }
					onChange={ ( next ) =>
						setAttributes( {
							postType: next,
							taxQuery: undefined,
							metaKey: '',
							orderBy:
								attributes.orderBy === 'meta'
									? 'date'
									: attributes.orderBy,
						} )
					}
				/>
				<RangeControl
					__nextHasNoMarginBottom
					__next40pxDefaultSize
					label={ __( 'Anzahl pro Seite', 'cf65-blocks' ) }
					min={ 1 }
					max={ 50 }
					value={ attributes.perPage ?? 6 }
					onChange={ ( next ) =>
						setAttributes( { perPage: next ?? 6 } )
					}
				/>
				{ ! inherit && (
					<>
						<RangeControl
							__nextHasNoMarginBottom
							__next40pxDefaultSize
							label={ __( 'Überspringen', 'cf65-blocks' ) }
							help={ __(
								'Die ersten Beiträge auslassen, z. B. wenn ein anderer Block sie schon zeigt.',
								'cf65-blocks'
							) }
							min={ 0 }
							max={ 100 }
							value={ attributes.offset ?? 0 }
							onChange={ ( next ) =>
								setAttributes( { offset: next ?? 0 } )
							}
						/>
						<SelectControl
							__nextHasNoMarginBottom
							__next40pxDefaultSize
							label={ __( 'Sortieren nach', 'cf65-blocks' ) }
							value={ attributes.orderBy ?? 'date' }
							options={ ORDER_BY }
							onChange={ ( next ) =>
								setAttributes( { orderBy: next } )
							}
						/>
						{ attributes.orderBy === 'meta' && (
							<>
								<SelectControl
									__nextHasNoMarginBottom
									__next40pxDefaultSize
									label={ __( 'Feld', 'cf65-blocks' ) }
									help={
										sortFields.length
											? undefined
											: __(
													'Keine sortierbaren Felder für diesen Inhaltstyp gefunden.',
													'cf65-blocks'
												)
									}
									value={ attributes.metaKey ?? '' }
									options={ [
										{
											label: __(
												'— wählen —',
												'cf65-blocks'
											),
											value: '',
										},
										...sortFields.map( ( field ) => ( {
											label: field.label,
											value: field.name,
										} ) ),
									] }
									onChange={ ( next ) =>
										setAttributes( { metaKey: next } )
									}
								/>
								<SelectControl
									__nextHasNoMarginBottom
									__next40pxDefaultSize
									label={ __( 'Vergleich', 'cf65-blocks' ) }
									value={ attributes.metaType ?? 'text' }
									options={ [
										{
											label: __(
												'Als Text',
												'cf65-blocks'
											),
											value: 'text',
										},
										{
											label: __(
												'Als Zahl',
												'cf65-blocks'
											),
											value: 'number',
										},
									] }
									onChange={ ( next ) =>
										setAttributes( { metaType: next } )
									}
								/>
							</>
						) }
						{ attributes.orderBy !== 'rand' && (
							<SelectControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __( 'Reihenfolge', 'cf65-blocks' ) }
								value={ attributes.order ?? 'desc' }
								options={ [
									{
										label: __(
											'Absteigend',
											'cf65-blocks'
										),
										value: 'desc',
									},
									{
										label: __(
											'Aufsteigend',
											'cf65-blocks'
										),
										value: 'asc',
									},
								] }
								onChange={ ( next ) =>
									setAttributes( { order: next } )
								}
							/>
						) }
					</>
				) }
				<SelectControl
					__nextHasNoMarginBottom
					__next40pxDefaultSize
					label={ __( 'Seitenzahlen', 'cf65-blocks' ) }
					help={
						inherit
							? __(
									'Im Archiv die Seiten des Archivs (…/page/2/).',
									'cf65-blocks'
								)
							: __(
									'Links zu weiteren Seiten unter dem Raster (eigener URL-Parameter pro Block).',
									'cf65-blocks'
								)
					}
					value={ attributes.pagination ?? 'none' }
					options={ [
						{ label: __( 'Ohne', 'cf65-blocks' ), value: 'none' },
						{
							label: __( 'Seitenzahlen', 'cf65-blocks' ),
							value: 'numbers',
						},
					] }
					onChange={ ( next ) =>
						setAttributes( { pagination: next } )
					}
				/>
			</PanelBody>

			{ ! inherit && (
				<PanelBody
					title={ __( 'Filter', 'cf65-blocks' ) }
					initialOpen={ false }
				>
					{ taxonomies.map( ( taxonomy ) => (
						<TermsField
							key={ taxonomy.slug }
							taxonomy={ taxonomy }
							value={
								Array.isArray( taxQuery[ taxonomy.slug ] )
									? taxQuery[ taxonomy.slug ]
									: []
							}
							onChange={ ( ids ) =>
								setAttributes( {
									taxQuery: setTaxTerms(
										taxQuery,
										taxonomy.slug,
										ids
									),
								} )
							}
						/>
					) ) }
					<FormTokenField
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __( 'Autoren', 'cf65-blocks' ) }
						value={ selectedAuthors.map(
							( id ) => authorById.get( id ) ?? String( id )
						) }
						suggestions={ authors.map( ( user ) => user.name ) }
						__experimentalExpandOnFocus
						onChange={ ( tokens ) => {
							const ids = tokens
								.map( ( token ) =>
									authorByName.get(
										typeof token === 'string'
											? token
											: token.value
									)
								)
								.filter( ( id ) => Number.isInteger( id ) );
							setAttributes( {
								authors: ids.length ? ids : undefined,
							} );
						} }
					/>
					<IdsField
						label={ __(
							'Nur diese Beiträge (IDs)',
							'cf65-blocks'
						) }
						help={ __( 'Durch Komma getrennt.', 'cf65-blocks' ) }
						value={ attributes.include }
						onChange={ ( ids ) =>
							setAttributes( { include: ids } )
						}
					/>
					<IdsField
						label={ __(
							'Beiträge ausschliessen (IDs)',
							'cf65-blocks'
						) }
						help={ __( 'Durch Komma getrennt.', 'cf65-blocks' ) }
						value={ attributes.exclude }
						onChange={ ( ids ) =>
							setAttributes( { exclude: ids } )
						}
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'Aktuellen Beitrag ausschliessen',
							'cf65-blocks'
						) }
						checked={ attributes.excludeCurrent !== false }
						onChange={ ( next ) =>
							setAttributes( { excludeCurrent: next } )
						}
					/>
				</PanelBody>
			) }
		</>
	);
}
