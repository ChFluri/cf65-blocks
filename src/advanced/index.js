/**
 * Editor-Erweiterung der erweiterten Optionen (UMSETZPLAN Kap. 4.5, 4.7)
 * für cf65-Blöcke mit den Panels „transform“, „motion“ (automatisch),
 * „customCss“ (automatisch), „dividers“, „borderAnimation“ und „blob“
 * (includes/Styles/panels.json).
 *
 * - Panels Transform/Motion/Eigenes CSS im Tab „Erweitert“, Divider/Bildform im Tab
 *   „Style“.
 * - Klassen und Variablen am Block wie im Frontend (AdvancedRenderer),
 *   damit Transform, Blob-Maske und Divider auch im Editor wirken.
 * - Divider-SVGs und Licht der Rahmen-Animation per Portal in das
 *   Block-Element (das gespeicherte Markup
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
import { isPanelHidden } from '../editor/roles';
import { blockPanels } from '../extensions/panels/definitions';
import { sanitizeColor, sanitizeNumber } from '../security/sanitize';
import {
	ATTRIBUTE as BACKGROUND_VIDEO,
	CLASS_NAME as BACKGROUND_VIDEO_CLASS,
	sanitizeBackgroundVideo,
} from './background-video';
import {
	BackgroundVideoPanel,
	BackgroundVideoPreview,
} from './background-video-panel';
import {
	ATTRIBUTE as BORDER_ANIMATION,
	BorderAnimationMarkup,
	sanitizeBorderAnimation,
} from './border-animation';
import { BorderAnimationPanel } from './border-animation-panel';
import { BlobPanel, DividersPanel } from './controls';
import { ATTRIBUTE as CUSTOM_CSS } from './custom-css';
import { CustomCssPanel, CustomCssStyle } from './custom-css-panel';
import {
	ATTRIBUTE as DIVIDERS,
	DividersMarkup,
	sanitizeDividers,
} from './dividers';
import { HoverPanel } from './hover-panel';
import { ATTRIBUTE as MOTION, previewOutput } from './motion';
import { MotionPanel, TransformPanel } from './panels';
import { PositionPanel } from './position-panel';
import { usePreview } from './preview';
import { blobUrl } from './shapes';
import { transformClasses } from './transform';
import { VisibilityPanel } from './visibility-panel';

const PANELS = [
	'transform',
	'motion',
	'overlay',
	'backgroundVideo',
	'position',
	'hover',
	'visibility',
	'dividers',
	'borderAnimation',
	'blob',
	'customCss',
];

/** Panel → Schlüssel im Role Manager (src/editor/roles.js). */
const ROLE_KEYS = {
	transform: 'transform',
	position: 'transform',
	hover: 'transform',
	motion: 'motion',
	dividers: 'shapes',
	borderAnimation: 'motion',
	blob: 'shapes',
	customCss: 'customCss',
};

/**
 * Unterstützte Panels, die die Person bearbeiten darf. Ausgeblendete wirken
 * weiter (Klassen, Divider, CSS), nur die Einstellungen fehlen.
 *
 * @param {Object<string, boolean>} support Unterstützte Panels.
 * @return {Object<string, boolean>} Bearbeitbare Panels.
 */
const editable = ( support ) =>
	Object.fromEntries(
		Object.entries( support ).map( ( [ panel, on ] ) => [
			panel,
			on && ! isPanelHidden( ROLE_KEYS[ panel ] ),
		] )
	);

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
 * Elemente im Block-Element (Editor-Iframe): Divider, Rahmen-Animation.
 * Ein leeres `<style>` dient
 * als Anker, um das Dokument des Iframes zu finden.
 *
 * @param {Object}  props
 * @param {string}  props.clientId Block.
 * @param {Element} props.children Inhalt.
 * @return {Element|null} Portal.
 */
function BlockPortal( { clientId, children } ) {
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
			{ target && createPortal( children, target ) }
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
		const edit = editable( support );
		const dividers =
			support.dividers && sanitizeDividers( attributes[ DIVIDERS ] );
		const video =
			support.backgroundVideo &&
			sanitizeBackgroundVideo( attributes[ BACKGROUND_VIDEO ] );
		const borderAnimation =
			support.borderAnimation &&
			sanitizeBorderAnimation( attributes[ BORDER_ANIMATION ] );
		return (
			<>
				<BlockEdit { ...props } />
				{ ( video || dividers || borderAnimation ) && (
					<BlockPortal clientId={ clientId }>
						{ video && <BackgroundVideoPreview value={ video } /> }
						{ dividers && <DividersMarkup value={ dividers } /> }
						{ borderAnimation && (
							<BorderAnimationMarkup attributes={ attributes } />
						) }
					</BlockPortal>
				) }
				{ support.customCss && attributes[ CUSTOM_CSS ] && (
					<CustomCssStyle attributes={ attributes } />
				) }
				{ isSelected && any( edit ) && (
					<>
						<StylePanels.Fill>
							{ edit.backgroundVideo && (
								<BackgroundVideoPanel { ...panelProps } />
							) }
							{ edit.borderAnimation && (
								<BorderAnimationPanel { ...panelProps } />
							) }
							{ edit.dividers && (
								<DividersPanel { ...panelProps } />
							) }
							{ edit.blob && <BlobPanel { ...panelProps } /> }
						</StylePanels.Fill>
						<AdvancedPanels.Fill>
							{ edit.motion && (
								<MotionPanel
									clientId={ clientId }
									{ ...panelProps }
								/>
							) }
							{ edit.transform && (
								<TransformPanel { ...panelProps } />
							) }
							{ edit.position && (
								<PositionPanel { ...panelProps } />
							) }
							{ edit.hover && <HoverPanel { ...panelProps } /> }
							{ edit.visibility && (
								<VisibilityPanel { ...panelProps } />
							) }
							{ edit.customCss && (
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
		...( support.hover &&
		sanitizeNumber( attributes.styleOpacityHover ) !== null
			? [ 'cf65-opacity-hover' ]
			: [] ),
		...( support.hover && attributes.styleHoverParent === true
			? [ 'cf65-hover-box' ]
			: [] ),
		...( preview?.classes ?? [] ),
		...( support.position &&
		Object.values( attributes.stylePosition ?? {} ).includes( 'absolute' )
			? [ 'cf65-is-absolute' ]
			: [] ),
		...( support.backgroundVideo &&
		sanitizeBackgroundVideo( attributes[ BACKGROUND_VIDEO ] )
			? [ BACKGROUND_VIDEO_CLASS ]
			: [] ),
		...( support.overlay &&
		[ 'Color', 'ColorHover', 'Color2' ].some( ( key ) =>
			sanitizeColor( attributes[ `styleOverlay${ key }` ] )
		)
			? [ 'cf65-has-overlay' ]
			: [] ),
		...( blob ? [ 'cf65-blob' ] : [] ),
		...( dividers ? [ 'cf65-has-dividers' ] : [] ),
		...( support.borderAnimation &&
		sanitizeBorderAnimation( attributes[ BORDER_ANIMATION ] )
			? [ 'cf65-has-border-anim' ]
			: [] ),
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
