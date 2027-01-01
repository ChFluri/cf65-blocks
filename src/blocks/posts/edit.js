/**
 * Editor des Posts-Blocks.
 *
 * - Feste Layouts (Karte, Liste): Vorschau vom Server (ServerSideRender),
 *   also genau das HTML der Seite, inklusive Seitenzahlen.
 * - Item-Template: die Innenblöcke für jeden Beitrag der Abfrage, mit dessen
 *   `postId` im Block-Kontext (Beiträge über die Editor-Route
 *   `cf65-blocks/v1/posts/preview`, die dieselbe Abfrage baut).
 */
import apiFetch from '@wordpress/api-fetch';
import {
	InspectorControls,
	store as blockEditorStore,
	useBlockProps,
} from '@wordpress/block-editor';
import { createBlocksFromInnerBlocksTemplate } from '@wordpress/blocks';
import {
	Button,
	Disabled,
	PanelBody,
	Placeholder,
	Spinner,
} from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import * as serverSideRender from '@wordpress/server-side-render';

import ColorPanel from '../../components/color-panel';
import { ShadowControl } from '../../components/effect-controls';
import InspectorTabs from '../../components/inspector-tabs';
import LengthControl from '../../components/length-control';
import ResponsiveLength from '../../components/responsive-length';
import { PartTypographyPanel } from '../../components/text-style-panels';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';
import LayoutPanel from './layout-panel';
import { ButtonPanel, ContentPanel, ImagePanel } from './style-panels';
import { queryAttributes } from './query';
import QueryPanel from './query-panel';
import TemplateItems, { EmptyTemplateItem } from './template-items';
import { TEMPLATES } from './templates';

// Benannter Export erst ab WordPress 6.8; WordPress 6.7 kennt nur den
// Standard-Export (seither veraltet).
const ServerSideRender =
	serverSideRender.ServerSideRender ?? serverSideRender.default;

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;

/**
 * Beiträge der Abfrage für das Item-Template (erste Seite).
 *
 * @param {Object}  attributes Attribute.
 * @param {boolean} enabled    Nur im Template-Modus abrufen.
 * @return {Array<{id: number, type: string}>|null} Beiträge (null = lädt).
 */
function usePreviewItems( attributes, enabled ) {
	const postId = useSelect( ( select ) => {
		const id = select( 'core/editor' )?.getCurrentPostId?.();
		return Number.isInteger( id ) ? id : 0;
	}, [] );
	const key = JSON.stringify( queryAttributes( attributes ) );
	const [ items, setItems ] = useState( null );

	useEffect( () => {
		if ( ! enabled ) {
			return undefined;
		}
		let active = true;
		const timer = setTimeout( () => {
			apiFetch( {
				path: '/cf65-blocks/v1/posts/preview',
				method: 'POST',
				data: { attributes: JSON.parse( key ), postId },
			} )
				.then( ( list ) => active && setItems( list ) )
				.catch( () => active && setItems( [] ) );
		}, 300 );
		return () => {
			active = false;
			clearTimeout( timer );
		};
	}, [ key, postId, enabled ] );

	return items;
}

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { uniqueId } = attributes;
	const layout = attributes.layout ?? 'card';
	const isTemplate = layout === 'template';

	useUniqueId( clientId, uniqueId, setAttributes );

	const blocks = useSelect(
		( select ) => select( blockEditorStore ).getBlocks( clientId ),
		[ clientId ]
	);
	const { replaceInnerBlocks } = useDispatch( blockEditorStore );
	const items = usePreviewItems( attributes, isTemplate );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	// Feste Layouts: Klasse und Stile trägt das HTML vom Server.
	const blockProps = useBlockProps( {
		className: isTemplate
			? `${ blockClassName( 'posts', uniqueId ) } is-layout-template`
			: 'cf65-posts-editor',
	} );
	const props = { attributes, setAttributes };

	const color = ( attr, label, hover = true ) => ( {
		label,
		value: attributes[ attr ],
		onChange: ( next ) => setAttributes( { [ attr ]: next } ),
		hover: hover
			? {
					value: attributes[ `${ attr }Hover` ],
					onChange: ( next ) =>
						setAttributes( { [ `${ attr }Hover` ]: next } ),
				}
			: undefined,
	} );

	let body;
	if ( ! isTemplate ) {
		// Attribute von Block-Supports (`style`) entfernen wir selbst:
		// skipBlockSupportAttributes lässt in WordPress 6.7 ein leeres
		// `style` stehen, das der Block nicht registriert (Fehler 400).
		const { style, ...previewAttributes } = attributes;
		body = (
			<Disabled>
				<ServerSideRender
					block={ metadata.name }
					attributes={ previewAttributes }
					httpMethod="POST"
					LoadingResponsePlaceholder={ Spinner }
				/>
			</Disabled>
		);
	} else if ( ! blocks.length ) {
		body = (
			<Placeholder
				icon="grid-view"
				label={ __( 'Item-Template', 'cf65-blocks' ) }
				instructions={ __(
					'Vorlage wählen, danach frei anpassen.',
					'cf65-blocks'
				) }
			>
				{ TEMPLATES.map( ( template ) => (
					<Button
						key={ template.name }
						variant="secondary"
						onClick={ () =>
							replaceInnerBlocks(
								clientId,
								createBlocksFromInnerBlocksTemplate(
									template.blocks
								)
							)
						}
					>
						{ template.label }
					</Button>
				) ) }
			</Placeholder>
		);
	} else if ( items === null ) {
		body = <Spinner />;
	} else {
		body = (
			<>
				{ ! items.length && (
					<p className="cf65-posts__empty">
						{ __(
							'Keine Beiträge gefunden – das Template wird ohne Beitrag gezeigt.',
							'cf65-blocks'
						) }
					</p>
				) }
				<ul className="cf65-posts__grid">
					{ items.length ? (
						<TemplateItems items={ items } blocks={ blocks } />
					) : (
						<EmptyTemplateItem />
					) }
				</ul>
			</>
		);
	}

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<>
							<QueryPanel { ...props } />
							<LayoutPanel { ...props } />
							{ ! isTemplate && <ContentPanel { ...props } /> }
						</>
					}
					style={
						<>
							<PanelBody
								title={ __( 'Einträge', 'cf65-blocks' ) }
							>
								<ResponsiveLength
									{ ...props }
									attribute="itemPadding"
									label={ __(
										'Innenabstand',
										'cf65-blocks'
									) }
								/>
								<LengthControl
									label={ __( 'Eckenradius', 'cf65-blocks' ) }
									value={ attributes.itemRadius }
									onChange={ ( next ) =>
										setAttributes( { itemRadius: next } )
									}
								/>
								<LengthControl
									label={ __(
										'Rahmenbreite',
										'cf65-blocks'
									) }
									value={ attributes.itemBorderWidth }
									onChange={ ( next ) =>
										setAttributes( {
											itemBorderWidth: next,
										} )
									}
									maxPx={ 20 }
								/>
								<ShadowControl
									{ ...props }
									attribute="itemShadow"
									label={ __( 'Schatten', 'cf65-blocks' ) }
								/>
							</PanelBody>
							{ ! isTemplate && (
								<>
									<ImagePanel { ...props } />
									<PartTypographyPanel
										{ ...props }
										title={ __( 'Titel', 'cf65-blocks' ) }
										part="title"
										lineHeight={ 1.3 }
									/>
									<PartTypographyPanel
										{ ...props }
										title={ __(
											'Datum, Autor',
											'cf65-blocks'
										) }
										part="meta"
									/>
									<PartTypographyPanel
										{ ...props }
										title={ __( 'Auszug', 'cf65-blocks' ) }
										part="excerpt"
									/>
									<PartTypographyPanel
										{ ...props }
										title={ __(
											'Button-Schrift',
											'cf65-blocks'
										) }
										part="button"
									/>
									<ButtonPanel { ...props } />
								</>
							) }
							<ColorPanel
								title={ __( 'Farben', 'cf65-blocks' ) }
								colorSettings={ [
									color(
										'itemBackground',
										__(
											'Eintrag, Hintergrund',
											'cf65-blocks'
										)
									),
									color(
										'itemBorderColor',
										__( 'Eintrag, Rahmen', 'cf65-blocks' )
									),
									color(
										'titleColor',
										__( 'Titel', 'cf65-blocks' )
									),
									color(
										'metaColor',
										__( 'Datum, Autor', 'cf65-blocks' ),
										false
									),
									color(
										'textColor',
										__( 'Text', 'cf65-blocks' ),
										false
									),
									color(
										'buttonColor',
										__(
											'Button, Seitenzahlen',
											'cf65-blocks'
										)
									),
									...( isTemplate
										? []
										: [
												color(
													'buttonBackground',
													__(
														'Button, Hintergrund',
														'cf65-blocks'
													)
												),
												color(
													'buttonBorderColor',
													__(
														'Button, Rahmen',
														'cf65-blocks'
													)
												),
											] ),
								] }
							/>
						</>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<div { ...blockProps }>{ body }</div>
		</>
	);
}
