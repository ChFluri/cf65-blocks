/**
 * Editor: Leiste mit den Folien (Nummern, „+“), darunter nur die aktive
 * Folie. Aktiv ist die Folie, in der gerade etwas ausgewählt ist, sonst die
 * zuletzt angeklickte bzw. die erste.
 */
import {
	InspectorControls,
	store as blockEditorStore,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { createBlock } from '@wordpress/blocks';
import {
	Button,
	PanelBody,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

import ColorPanel from '../../components/color-panel';
import InspectorTabs from '../../components/inspector-tabs';
import ResponsiveLength from '../../components/responsive-length';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';
import { TRACK_CLASS } from './save';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;
const ALLOWED_BLOCKS = [ 'cf65/carousel-slide' ];
const TEMPLATE = [ 1, 2, 3 ].map( () => [
	'cf65/carousel-slide',
	{},
	[ [ 'cf65/text' ] ],
] );

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { uniqueId } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const { slides, selectedSlide } = useSelect(
		( select ) => {
			const { getBlockOrder, getSelectedBlockClientId, getBlockParents } =
				select( blockEditorStore );
			const ids = getBlockOrder( clientId );
			const selected = getSelectedBlockClientId();
			const path = selected
				? [ selected, ...getBlockParents( selected, true ) ]
				: [];
			return {
				slides: ids,
				selectedSlide:
					path.find( ( id ) => ids.includes( id ) ) ?? null,
			};
		},
		[ clientId ]
	);
	const { insertBlock, selectBlock } = useDispatch( blockEditorStore );
	const [ clicked, setClicked ] = useState( null );

	const current =
		selectedSlide ??
		( slides.includes( clicked ) ? clicked : slides[ 0 ] ) ??
		null;

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const hideOthers = slides
		.filter( ( id ) => id !== current )
		.map( ( id ) => `#block-${ id }` )
		.join( ',' );

	const blockProps = useBlockProps( {
		className: blockClassName( 'carousel', uniqueId ),
	} );
	const innerBlocksProps = useInnerBlocksProps(
		{ className: TRACK_CLASS },
		{
			allowedBlocks: ALLOWED_BLOCKS,
			template: TEMPLATE,
			orientation: 'horizontal',
			renderAppender: false,
		}
	);
	const props = { attributes, setAttributes };

	const addSlide = () => {
		const block = createBlock( 'cf65/carousel-slide', {}, [
			createBlock( 'cf65/text' ),
		] );
		insertBlock( block, slides.length, clientId, false );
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
						<PanelBody title={ __( 'Carousel', 'cf65-blocks' ) }>
							<TextControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __( 'Bezeichnung', 'cf65-blocks' ) }
								help={ __(
									'Für Screenreader, z. B. „Kundenstimmen“. Leer: „Carousel“.',
									'cf65-blocks'
								) }
								value={ attributes.label ?? '' }
								onChange={ ( next ) =>
									setAttributes( { label: next } )
								}
							/>
							<ToggleControl
								__nextHasNoMarginBottom
								label={ __( 'Pfeile', 'cf65-blocks' ) }
								checked={ attributes.showArrows !== false }
								onChange={ ( next ) =>
									setAttributes( { showArrows: next } )
								}
							/>
							<ToggleControl
								__nextHasNoMarginBottom
								label={ __( 'Punkte', 'cf65-blocks' ) }
								checked={ attributes.showDots !== false }
								onChange={ ( next ) =>
									setAttributes( { showDots: next } )
								}
							/>
							<ResponsiveLength
								{ ...props }
								attribute="gap"
								label={ __(
									'Abstand zwischen Folien',
									'cf65-blocks'
								) }
							/>
						</PanelBody>
					}
					style={
						<ColorPanel
							title={ __( 'Farben', 'cf65-blocks' ) }
							colorSettings={ [
								color(
									'arrowColor',
									__( 'Pfeile', 'cf65-blocks' )
								),
								color(
									'arrowBackground',
									__( 'Pfeile, Hintergrund', 'cf65-blocks' )
								),
								color(
									'dotColor',
									__( 'Punkte', 'cf65-blocks' )
								),
								color(
									'dotActiveColor',
									__( 'Aktiver Punkt', 'cf65-blocks' )
								),
								color(
									'textColor',
									__( 'Text', 'cf65-blocks' )
								),
							] }
						/>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			{ hideOthers && <style>{ `${ hideOthers }{display:none}` }</style> }
			<div { ...blockProps }>
				<div { ...innerBlocksProps } />
				<div className="cf65-carousel__editor-nav">
					{ slides.map( ( id, index ) => (
						<Button
							key={ id }
							size="small"
							variant={ id === current ? 'primary' : 'secondary' }
							aria-pressed={ id === current }
							label={ sprintf(
								/* translators: %d: Nummer der Folie. */
								__( 'Folie %d', 'cf65-blocks' ),
								index + 1
							) }
							onClick={ () => setClicked( id ) }
						>
							{ index + 1 }
						</Button>
					) ) }
					<Button
						icon="plus"
						size="small"
						label={ __( 'Folie hinzufügen', 'cf65-blocks' ) }
						onClick={ addSlide }
					/>
					{ current && (
						<Button
							size="small"
							variant="link"
							onClick={ () => selectBlock( current ) }
						>
							{ __( 'Folie auswählen', 'cf65-blocks' ) }
						</Button>
					) }
				</div>
			</div>
		</>
	);
}
