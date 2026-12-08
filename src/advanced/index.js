/**
 * Editor-Erweiterung der erweiterten Optionen (UMSETZPLAN Kap. 4.5, 4.7)
 * für cf65-Blöcke mit den Panels „transform“, „motion“ (automatisch),
 * „customCss“ (automatisch), „dividers“ und „blob“
 * (includes/Styles/panels.json).
 *
 * - Panels Transform/Motion/Eigenes CSS im Tab „Erweitert“, Divider/Bildform im Tab
 *   „Style“.
 * - Klassen und Variablen am Block wie im Frontend (AdvancedRenderer),
 *   damit Transform, Blob-Maske und Divider auch im Editor wirken.
 * - Divider-SVGs per Portal in das Block-Element (das gespeicherte Markup
 *   enthält sie nicht).
 * - Bewegung nur als Vorschau (Knopf im Panel).
 * - Eigenes CSS wirkt sofort, auch ohne ausgewählten Block.
 */
import { getBlockType } from '@wordpress/blocks';
import { createHigherOrderComponent } from '@wordpress/compose';
import {
	createPortal,
	useLayoutEffect,
	useRef,
	useState,
} from '@wordpress/element';
import { addFilter } from '@wordpress/hooks';

import { AdvancedPanels, StylePanels } from '../components/inspector-tabs';
import { blockPanels } from '../extensions/panels/definitions';
import { BlobPanel, DividersPanel } from './controls';
import { ATTRIBUTE as CUSTOM_CSS } from './custom-css';
import { CustomCssPanel, CustomCssStyle } from './custom-css-panel';
import {
	ATTRIBUTE as DIVIDERS,
	DividersMarkup,
	sanitizeDividers,
} from './dividers';
import { ATTRIBUTE as MOTION, previewOutput } from './motion';
import { MotionPanel, TransformPanel } from './panels';
import { usePreview } from './preview';
import { blobUrl } from './shapes';
import { transformClasses } from './transform';

const PANELS = [ 'transform', 'motion', 'dividers', 'blob', 'customCss' ];

/**
 * @param {string} name Blockname.
 * @return {Object<string, boolean>} Unterstützte Panels.
 */
function supported( name ) {
	const panels =
		typeof name === 'string' && name.startsWith( 'cf65/' )
			? blockPanels( getBlockType( name ) )
			: [];
	return Object.fromEntries(
		PANELS.map( ( panel ) => [ panel, panels.includes( panel ) ] )
	);
}

/**
 * @param {Object<string, boolean>} support Unterstützte Panels.
 * @return {boolean} Mindestens eines.
 */
const any = ( support ) => Object.values( support ).some( Boolean );

/**
 * Divider-SVGs im Block-Element (Editor-Iframe). Ein leeres `<style>` dient
 * als Anker, um das Dokument des Iframes zu finden.
 *
 * @param {Object}  props
 * @param {string}  props.clientId Block.
 * @param {unknown} props.value    Attribut `cf65Dividers`.
 * @return {Element|null} Portal.
 */
function DividersPortal( { clientId, value } ) {
	const anchor = useRef();
	const [ target, setTarget ] = useState( null );
	useLayoutEffect( () => {
		setTarget(
			anchor.current?.ownerDocument.getElementById(
				`block-${ clientId }`
			) ?? null
		);
	}, [ clientId ] );
	return (
		<>
			<style ref={ anchor } />
			{ target &&
				createPortal( <DividersMarkup value={ value } />, target ) }
		</>
	);
}

const withAdvancedPanels = createHigherOrderComponent(
	( BlockEdit ) => ( props ) => {
		const { name, isSelected, attributes, setAttributes, clientId } = props;
		const support = supported( name );
		if ( ! any( support ) ) {
			return <BlockEdit { ...props } />;
		}
		const panelProps = { attributes, setAttributes };
		const dividers =
			support.dividers && sanitizeDividers( attributes[ DIVIDERS ] );
		return (
			<>
				<BlockEdit { ...props } />
				{ dividers && (
					<DividersPortal
						clientId={ clientId }
						value={ attributes[ DIVIDERS ] }
					/>
				) }
				{ support.customCss && attributes[ CUSTOM_CSS ] && (
					<CustomCssStyle attributes={ attributes } />
				) }
				{ isSelected && (
					<>
						<StylePanels.Fill>
							{ support.dividers && (
								<DividersPanel { ...panelProps } />
							) }
							{ support.blob && <BlobPanel { ...panelProps } /> }
						</StylePanels.Fill>
						<AdvancedPanels.Fill>
							{ support.motion && (
								<MotionPanel
									clientId={ clientId }
									{ ...panelProps }
								/>
							) }
							{ support.transform && (
								<TransformPanel { ...panelProps } />
							) }
							{ support.customCss && (
								<CustomCssPanel
									key={ clientId }
									name={ name }
									{ ...panelProps }
								/>
							) }
						</AdvancedPanels.Fill>
					</>
				) }
			</>
		);
	},
	'withCf65AdvancedPanels'
);

/**
 * Block mit Klassen/Variablen und ggf. laufender Bewegungs-Vorschau.
 *
 * @param {Object}                     props
 * @param {(props: Object) => Element} props.BlockListBlock Originalkomponente.
 * @param {Object}                     props.blockProps     Props des Blocks.
 * @param {Object<string, boolean>}    props.support        Unterstützte Panels.
 * @return {Element} Block.
 */
function AdvancedBlock( { BlockListBlock, blockProps, support } ) {
	const { attributes } = blockProps;
	const playing = usePreview( blockProps.clientId );
	const preview =
		playing && support.motion
			? previewOutput( attributes[ MOTION ] )
			: null;
	const blob = support.blob ? blobUrl( attributes.styleBlob ) : null;
	const dividers =
		support.dividers && sanitizeDividers( attributes[ DIVIDERS ] );

	const added = [
		...( support.transform ? transformClasses( attributes ) : [] ),
		...( preview?.classes ?? [] ),
		...( blob ? [ 'cf65-blob' ] : [] ),
		...( dividers ? [ 'cf65-has-dividers' ] : [] ),
	];
	if ( ! added.length ) {
		return <BlockListBlock { ...blockProps } />;
	}
	const vars = {
		...( preview?.vars ?? {} ),
		...( blob ? { '--cf65-blob': blob } : {} ),
	};
	const wrapperProps = Object.keys( vars ).length
		? {
				...blockProps.wrapperProps,
				style: { ...blockProps.wrapperProps?.style, ...vars },
			}
		: blockProps.wrapperProps;
	return (
		<BlockListBlock
			{ ...blockProps }
			className={ [ blockProps.className, ...added ]
				.filter( Boolean )
				.join( ' ' ) }
			wrapperProps={ wrapperProps }
		/>
	);
}

const withAdvancedClasses = createHigherOrderComponent(
	( BlockListBlock ) => ( props ) => {
		const support = supported( props.name );
		if ( ! any( support ) ) {
			return <BlockListBlock { ...props } />;
		}
		return (
			<AdvancedBlock
				BlockListBlock={ BlockListBlock }
				blockProps={ props }
				support={ support }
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
