import {
	InnerBlocks,
	InspectorControls,
	store as blockEditorStore,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { PanelBody } from '@wordpress/components';
import { useSelect } from '@wordpress/data';
import { __, sprintf } from '@wordpress/i18n';

import ColorPanel from '../../components/color-panel';
import { verticalIcons } from '../../components/control-icons';
import InspectorTabs from '../../components/inspector-tabs';
import LinkPanel from '../../components/link-panel';
import { TEXT_ALIGN_OPTIONS, VERTICAL_OPTIONS } from '../../components/options';
import ResponsiveLength from '../../components/responsive-length';
import ResponsiveSelect from '../../components/responsive-select';
import { sideList } from '../../components/side-list';
import SidesControl from '../../components/sides-control';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import { withPanels } from '../../extensions/panels/definitions';
import metadata from './block.json';
import InnerBlocksPanel from './inner-blocks-panel';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;
const PADDING_SIDES = sideList( 'padding', 'padding' );

/** Lage in der Zeile; ohne Angabe gilt die Ausrichtung der Spalten. */
const SELF_OPTIONS = [
	...VERTICAL_OPTIONS,
	{
		label: __( 'Gleich hoch', 'cf65-blocks' ),
		value: 'stretch',
		icon: verticalIcons.stretch,
	},
];

const ORDER_OPTIONS = [
	{ label: __( 'Wie im Editor', 'cf65-blocks' ), value: '' },
	{ label: __( 'Zuerst', 'cf65-blocks' ), value: '-1' },
	...Array.from( { length: 12 }, ( _, i ) => ( {
		label:
			i === 0
				? __( 'Zuletzt', 'cf65-blocks' )
				: sprintf(
						/* translators: %s: Platz unter den Spalten, die zuletzt stehen. */
						__( 'Zuletzt, an %s. Stelle', 'cf65-blocks' ),
						i + 1
					),
		value: String( i + 1 ),
	} ) ),
];

export default function Edit( {
	attributes,
	setAttributes,
	clientId,
	context,
} ) {
	const { uniqueId } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const hasChildren = useSelect(
		( select ) => select( blockEditorStore ).getBlockCount( clientId ) > 0,
		[ clientId ]
	);

	const blockProps = useBlockProps( {
		className: blockClassName( 'column', uniqueId ),
	} );
	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		templateLock: false,
		renderAppender: hasChildren
			? undefined
			: InnerBlocks.ButtonBlockAppender,
	} );
	const props = { attributes, setAttributes };

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<>
							<PanelBody
								title={ __( 'Grösse & Lage', 'cf65-blocks' ) }
							>
								<ResponsiveLength
									{ ...props }
									attribute="width"
									label={ __( 'Breite', 'cf65-blocks' ) }
								/>
								<SidesControl
									{ ...props }
									label={ __(
										'Innenabstand',
										'cf65-blocks'
									) }
									shared={ [ { attribute: 'padding' } ] }
									sides={ PADDING_SIDES }
								/>
								<ResponsiveLength
									{ ...props }
									attribute="minHeight"
									label={ __( 'Mindesthöhe', 'cf65-blocks' ) }
								/>
								<ResponsiveSelect
									{ ...props }
									attribute="textAlign"
									label={ __(
										'Textausrichtung',
										'cf65-blocks'
									) }
									options={ TEXT_ALIGN_OPTIONS }
								/>
								<ResponsiveSelect
									{ ...props }
									attribute="alignSelf"
									label={ __(
										'Lage der Spalte',
										'cf65-blocks'
									) }
									options={ SELF_OPTIONS }
								/>
								<ResponsiveSelect
									{ ...props }
									attribute="order"
									label={ __( 'Reihenfolge', 'cf65-blocks' ) }
									options={ ORDER_OPTIONS }
								/>
								<p className="components-base-control__help">
									{ __(
										'Ändert nur die Darstellung. Tastatur und Screenreader folgen der Reihenfolge im Editor.',
										'cf65-blocks'
									) }
								</p>
							</PanelBody>
							<InnerBlocksPanel { ...props } />
							<LinkPanel
								{ ...props }
								postType={ context?.postType }
								labelAttribute="linkLabel"
								help={ __(
									'Die ganze Spalte wird anklickbar. Buttons und Links darin behalten ihr eigenes Ziel.',
									'cf65-blocks'
								) }
								warning={
									! attributes.linkLabel?.trim()
										? __(
												'Ohne Beschriftung ist der Link für Screenreader nicht verständlich.',
												'cf65-blocks'
											)
										: undefined
								}
							/>
						</>
					}
					style={
						<ColorPanel
							title={ __( 'Farben', 'cf65-blocks' ) }
							colorSettings={ [
								{
									label: __( 'Hintergrund', 'cf65-blocks' ),
									value: attributes.backgroundColor,
									onChange: ( next ) =>
										setAttributes( {
											backgroundColor: next,
										} ),
									hover: {
										value: attributes.backgroundColorHover,
										onChange: ( next ) =>
											setAttributes( {
												backgroundColorHover: next,
											} ),
									},
								},
							] }
						/>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<div { ...innerBlocksProps } />
		</>
	);
}
