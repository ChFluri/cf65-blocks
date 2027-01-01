/**
 * Editor: Reiterleiste mit direkt bearbeitbaren Titeln (Attribut `title`
 * der Tabs), darunter nur der Inhalt des aktiven Tabs. Aktiv ist der Tab,
 * in dem gerade etwas ausgewählt ist, sonst der zuletzt angeklickte bzw.
 * der Start-Tab.
 */
import {
	InspectorControls,
	RichText,
	store as blockEditorStore,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { createBlock } from '@wordpress/blocks';
import {
	Button,
	PanelBody,
	SelectControl,
	ToggleControl,
} from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

import ColorPanel from '../../components/color-panel';
import InspectorTabs from '../../components/inspector-tabs';
import { WEIGHT_OPTIONS } from '../../components/text-style-panels';
import LengthControl from '../../components/length-control';
import ResponsiveLength from '../../components/responsive-length';
import { TitleLevelControl } from '../../components/title-level';
import { withPanels } from '../../extensions/panels/definitions';
import { useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';
import { LIST_CLASS, TAB_CLASS, tabsClassName } from './save';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;
const ALLOWED_BLOCKS = [ 'cf65/tab' ];
const TEMPLATE = [ 1, 2, 3 ].map( ( number ) => [
	'cf65/tab',
	/* translators: %d: Nummer des Tabs. */
	{ title: sprintf( __( 'Tab %d', 'cf65-blocks' ), number ) },
	[ [ 'cf65/text' ] ],
] );

const ORIENTATION_OPTIONS = [
	{ label: __( 'Reiter oben', 'cf65-blocks' ), value: 'horizontal' },
	{ label: __( 'Reiter links', 'cf65-blocks' ), value: 'vertical' },
];

const ALIGN_OPTIONS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{ label: __( 'Anfang', 'cf65-blocks' ), value: 'start' },
	{ label: __( 'Mitte', 'cf65-blocks' ), value: 'center' },
	{ label: __( 'Ende', 'cf65-blocks' ), value: 'end' },
];

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { uniqueId, activeTab } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const { tabs, selectedTab } = useSelect(
		( select ) => {
			const { getBlocks, getSelectedBlockClientId, getBlockParents } =
				select( blockEditorStore );
			const list = getBlocks( clientId );
			const ids = list.map( ( block ) => block.clientId );
			const selected = getSelectedBlockClientId();
			const path = selected
				? [ selected, ...getBlockParents( selected, true ) ]
				: [];
			return {
				tabs: list,
				selectedTab: path.find( ( id ) => ids.includes( id ) ) ?? null,
			};
		},
		[ clientId ]
	);
	const { updateBlockAttributes, insertBlock, selectBlock } =
		useDispatch( blockEditorStore );
	const [ clicked, setClicked ] = useState( null );

	const ids = tabs.map( ( block ) => block.clientId );
	const start =
		ids[ Math.min( Math.max( 0, activeTab ?? 0 ), ids.length - 1 ) ];
	const current =
		selectedTab ?? ( ids.includes( clicked ) ? clicked : start ) ?? null;

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const hideOthers = ids
		.filter( ( id ) => id !== current )
		.map( ( id ) => `#block-${ id }` )
		.join( ',' );

	const blockProps = useBlockProps( {
		className: tabsClassName( attributes ),
	} );
	const { children, ...innerBlocksProps } = useInnerBlocksProps( blockProps, {
		allowedBlocks: ALLOWED_BLOCKS,
		template: TEMPLATE,
		renderAppender: false,
	} );
	const props = { attributes, setAttributes };

	const addTab = () => {
		const block = createBlock(
			'cf65/tab',
			{
				/* translators: %d: Nummer des Tabs. */
				title: sprintf( __( 'Tab %d', 'cf65-blocks' ), ids.length + 1 ),
			},
			[ createBlock( 'cf65/text' ) ]
		);
		insertBlock( block, ids.length, clientId, false );
		setClicked( block.clientId );
	};

	const color = ( attr, label ) => ( {
		label,
		value: attributes[ attr ],
		onChange: ( next ) => setAttributes( { [ attr ]: next } ),
	} );

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<PanelBody title={ __( 'Tabs', 'cf65-blocks' ) }>
							<SelectControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __( 'Anordnung', 'cf65-blocks' ) }
								help={ __(
									'„Reiter links“ gilt ab Tablet-Breite.',
									'cf65-blocks'
								) }
								value={ attributes.orientation }
								options={ ORIENTATION_OPTIONS }
								onChange={ ( next ) =>
									setAttributes( { orientation: next } )
								}
							/>
							<SelectControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __(
									'Beim Laden geöffnet',
									'cf65-blocks'
								) }
								value={ String(
									Math.min(
										Math.max( 0, activeTab ?? 0 ),
										Math.max( 0, tabs.length - 1 )
									)
								) }
								options={ tabs.map( ( block, index ) => ( {
									label:
										stripTags( block.attributes.title ) ||
										sprintf(
											/* translators: %d: Nummer des Tabs. */
											__( 'Tab %d', 'cf65-blocks' ),
											index + 1
										),
									value: String( index ),
								} ) ) }
								onChange={ ( next ) =>
									setAttributes( {
										activeTab: Number( next ),
									} )
								}
							/>
							<SelectControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __(
									'Ausrichtung der Reiter',
									'cf65-blocks'
								) }
								value={ attributes.tabsAlign ?? '' }
								options={ ALIGN_OPTIONS }
								onChange={ ( next ) =>
									setAttributes( {
										tabsAlign: next || undefined,
									} )
								}
							/>
							<TitleLevelControl
								value={ attributes.titleLevel }
								onChange={ ( next ) =>
									setAttributes( { titleLevel: next } )
								}
							/>
							<ToggleControl
								__nextHasNoMarginBottom
								label={ __(
									'Reiter füllen die ganze Breite',
									'cf65-blocks'
								) }
								help={ __(
									'Gilt für Reiter oben.',
									'cf65-blocks'
								) }
								checked={ attributes.tabFill === '1 1 0%' }
								onChange={ ( next ) =>
									setAttributes( {
										tabFill: next ? '1 1 0%' : undefined,
									} )
								}
							/>
							<LengthControl
								label={ __(
									'Eckenradius der Reiter',
									'cf65-blocks'
								) }
								value={ attributes.tabRadius }
								onChange={ ( next ) =>
									setAttributes( { tabRadius: next } )
								}
							/>
							<ResponsiveLength
								{ ...props }
								attribute="tabGap"
								label={ __(
									'Abstand zwischen Reitern',
									'cf65-blocks'
								) }
							/>
							<ResponsiveLength
								{ ...props }
								attribute="tabPadding"
								label={ __(
									'Innenabstand Reiter',
									'cf65-blocks'
								) }
							/>
							<ResponsiveLength
								{ ...props }
								attribute="panelPadding"
								label={ __(
									'Innenabstand Inhalt',
									'cf65-blocks'
								) }
							/>
						</PanelBody>
					}
					style={
						<>
							<PanelBody
								title={ __(
									'Schrift der Reiter',
									'cf65-blocks'
								) }
							>
								<ResponsiveLength
									{ ...props }
									attribute="tabSize"
									label={ __(
										'Schriftgrösse',
										'cf65-blocks'
									) }
								/>
								<SelectControl
									__nextHasNoMarginBottom
									__next40pxDefaultSize
									label={ __(
										'Schriftstärke',
										'cf65-blocks'
									) }
									value={ attributes.tabWeight ?? '' }
									options={ WEIGHT_OPTIONS }
									onChange={ ( next ) =>
										setAttributes( {
											tabWeight: next || undefined,
										} )
									}
								/>
							</PanelBody>
							<ColorPanel
								title={ __( 'Farben', 'cf65-blocks' ) }
								colorSettings={ [
									color(
										'tabColor',
										__( 'Reiter', 'cf65-blocks' )
									),
									color(
										'tabBackground',
										__(
											'Reiter-Hintergrund',
											'cf65-blocks'
										)
									),
									color(
										'tabHoverColor',
										__( 'Reiter (Hover)', 'cf65-blocks' )
									),
									color(
										'tabHoverBackground',
										__(
											'Reiter-Hintergrund (Hover)',
											'cf65-blocks'
										)
									),
									color(
										'activeColor',
										__( 'Aktiver Reiter', 'cf65-blocks' )
									),
									color(
										'activeBackground',
										__(
											'Aktiver Reiter, Hintergrund',
											'cf65-blocks'
										)
									),
									color(
										'indicatorColor',
										__( 'Markierung aktiv', 'cf65-blocks' )
									),
									color(
										'borderColor',
										__( 'Linie', 'cf65-blocks' )
									),
									color(
										'textColor',
										__( 'Text', 'cf65-blocks' )
									),
								] }
							/>
						</>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			{ hideOthers && <style>{ `${ hideOthers }{display:none}` }</style> }
			<div { ...innerBlocksProps }>
				<div className={ LIST_CLASS } role="tablist">
					{ tabs.map( ( block, index ) => (
						// Bedienung per Tastatur über die RichText-Felder darin.
						// eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/interactive-supports-focus
						<div
							key={ block.clientId }
							role="tab"
							aria-selected={ block.clientId === current }
							className={ [
								TAB_CLASS,
								block.clientId === current ? 'is-active' : null,
							]
								.filter( Boolean )
								.join( ' ' ) }
							onClick={ () => setClicked( block.clientId ) }
						>
							<RichText
								identifier="title"
								tagName="span"
								value={ block.attributes.title }
								allowedFormats={ [
									'core/bold',
									'core/italic',
									'cf65/dynamic',
								] }
								onChange={ ( next ) =>
									updateBlockAttributes( block.clientId, {
										title: next,
									} )
								}
								onFocus={ () => setClicked( block.clientId ) }
								placeholder={ sprintf(
									/* translators: %d: Nummer des Tabs. */
									__( 'Tab %d', 'cf65-blocks' ),
									index + 1
								) }
							/>
						</div>
					) ) }
					<Button
						icon="plus"
						size="small"
						label={ __( 'Tab hinzufügen', 'cf65-blocks' ) }
						onClick={ addTab }
					/>
					{ current && (
						<Button
							size="small"
							variant="link"
							onClick={ () => selectBlock( current ) }
						>
							{ __( 'Tab auswählen', 'cf65-blocks' ) }
						</Button>
					) }
				</div>
				{ children }
			</div>
		</>
	);
}

/**
 * @param {unknown} html RichText-Wert.
 * @return {string} Reiner Text.
 */
function stripTags( html ) {
	return typeof html === 'string'
		? html.replace( /<[^>]*>/g, '' ).trim()
		: '';
}
