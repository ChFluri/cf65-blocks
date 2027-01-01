/**
 * Editor: nur die aktive Folie (bei mehreren nebeneinander die Gruppe mit
 * ihr), die Bedienung als Vorschau und eine Leiste mit den Nummern und „+“. Aktiv ist die Folie, in der gerade etwas ausgewählt ist, sonst die
 * zuletzt angeklickte bzw. die erste.
 */
import {
	InspectorControls,
	store as blockEditorStore,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { createBlock } from '@wordpress/blocks';
import { Button } from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

import { useDevice } from '../../components/device-switch';
import InspectorTabs from '../../components/inspector-tabs';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';
import Controls from './controls';
import { LayoutPanels, StylePanels } from './panels';
import { runtimeClasses, slidesOn } from './runtime';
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
	const visible = slidesOn( attributes, useDevice() );
	const last = Math.max( 0, slides.length - visible );
	const first = Math.min( Math.max( 0, slides.indexOf( current ) ), last );
	const hideOthers = slides
		.filter( ( id, index ) => index < first || index >= first + visible )
		.map( ( id ) => `#block-${ id }` )
		.join( ',' );

	const blockProps = useBlockProps( {
		className: [
			blockClassName( 'carousel', uniqueId ),
			...runtimeClasses( attributes ),
		].join( ' ' ),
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

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={ <LayoutPanels { ...props } /> }
					style={ <StylePanels { ...props } /> }
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			{ hideOthers && <style>{ `${ hideOthers }{display:none}` }</style> }
			<div { ...blockProps }>
				<div { ...innerBlocksProps } />
				<Controls
					attributes={ attributes }
					current={ first }
					positions={ last + 1 }
				/>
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
