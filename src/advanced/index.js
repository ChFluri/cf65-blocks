/**
 * Editor-Erweiterung Transform und Motion Effects (UMSETZPLAN Kap. 4.5,
 * 4.7) für cf65-Blöcke mit den automatischen Panels „transform“ und
 * „motion“ (includes/Styles/panels.json).
 *
 * - Panels im Tab „Erweitert“.
 * - Klassen `cf65-transform`/`cf65-transform-hover` am Block, damit die
 *   Werte aus dem Block-CSS (CSS-Generator) auch im Editor wirken.
 * - Bewegung nur als Vorschau (Knopf im Panel): Der Block erhält dann kurz
 *   die Klassen und Variablen wie im Frontend.
 */
import { getBlockType } from '@wordpress/blocks';
import { createHigherOrderComponent } from '@wordpress/compose';
import { addFilter } from '@wordpress/hooks';

import { AdvancedPanels } from '../components/inspector-tabs';
import { blockPanels } from '../extensions/panels/definitions';
import { ATTRIBUTE, previewOutput } from './motion';
import { MotionPanel, TransformPanel } from './panels';
import { usePreview } from './preview';
import { transformClasses } from './transform';

/**
 * @param {string} name Blockname.
 * @return {{transform: boolean, motion: boolean}} Unterstützte Panels.
 */
function supported( name ) {
	const panels =
		typeof name === 'string' && name.startsWith( 'cf65/' )
			? blockPanels( getBlockType( name ) )
			: [];
	return {
		transform: panels.includes( 'transform' ),
		motion: panels.includes( 'motion' ),
	};
}

const withAdvancedPanels = createHigherOrderComponent(
	( BlockEdit ) => ( props ) => {
		const { name, isSelected } = props;
		const support = isSelected ? supported( name ) : null;
		if ( ! support || ( ! support.transform && ! support.motion ) ) {
			return <BlockEdit { ...props } />;
		}
		return (
			<>
				<BlockEdit { ...props } />
				<AdvancedPanels.Fill>
					{ support.motion && (
						<MotionPanel
							clientId={ props.clientId }
							attributes={ props.attributes }
							setAttributes={ props.setAttributes }
						/>
					) }
					{ support.transform && (
						<TransformPanel
							attributes={ props.attributes }
							setAttributes={ props.setAttributes }
						/>
					) }
				</AdvancedPanels.Fill>
			</>
		);
	},
	'withCf65AdvancedPanels'
);

/**
 * Block mit Transform-Klassen und ggf. laufender Vorschau.
 *
 * @param {Object}                     props
 * @param {(props: Object) => Element} props.BlockListBlock Originalkomponente.
 * @param {Object}                     props.blockProps     Props des Blocks.
 * @return {Element} Block.
 */
function AdvancedBlock( { BlockListBlock, blockProps } ) {
	const playing = usePreview( blockProps.clientId );
	const preview = playing
		? previewOutput( blockProps.attributes[ ATTRIBUTE ] )
		: null;
	const classes = [
		blockProps.className,
		...transformClasses( blockProps.attributes ),
		...( preview?.classes ?? [] ),
	].filter( Boolean );
	if ( classes.length === ( blockProps.className ? 1 : 0 ) ) {
		return <BlockListBlock { ...blockProps } />;
	}
	const wrapperProps = preview
		? {
				...blockProps.wrapperProps,
				style: { ...blockProps.wrapperProps?.style, ...preview.vars },
			}
		: blockProps.wrapperProps;
	return (
		<BlockListBlock
			{ ...blockProps }
			className={ classes.join( ' ' ) }
			wrapperProps={ wrapperProps }
		/>
	);
}

const withAdvancedClasses = createHigherOrderComponent(
	( BlockListBlock ) => ( props ) => {
		const support = supported( props.name );
		if ( ! support.transform && ! support.motion ) {
			return <BlockListBlock { ...props } />;
		}
		return (
			<AdvancedBlock
				BlockListBlock={ BlockListBlock }
				blockProps={ props }
			/>
		);
	},
	'withCf65AdvancedClasses'
);

/**
 * Registriert die Filter (einmal, im Editor-Skript).
 */
export function registerAdvanced() {
	addFilter(
		'editor.BlockEdit',
		'cf65-blocks/advanced/panels',
		withAdvancedPanels
	);
	addFilter(
		'editor.BlockListBlock',
		'cf65-blocks/advanced/classes',
		withAdvancedClasses
	);
}
