/**
 * Editor: Vorschau mit den Überschrift-Blöcken des Beitrags. Die echte
 * Liste baut der Server beim Anzeigen (TocRenderer) – dort zählen alle
 * Überschriften im fertigen HTML.
 */
import {
	InspectorControls,
	store as blockEditorStore,
	useBlockProps,
} from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import { useSelect } from '@wordpress/data';
import { __ } from '@wordpress/i18n';

import ColorPanel from '../../components/color-panel';
import InspectorTabs from '../../components/inspector-tabs';
import ResponsiveLength from '../../components/responsive-length';
import { PartTypographyPanel } from '../../components/text-style-panels';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';
import { collectHeadings, levelRange } from './headings';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;
const LEVEL_OPTIONS = [ 2, 3, 4, 5, 6 ].map( ( level ) => ( {
	label: `H${ level }`,
	value: String( level ),
} ) );

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { uniqueId, title, showTitle } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const range = levelRange( attributes );
	const blocks = useSelect(
		( select ) => select( blockEditorStore ).getBlocks(),
		[]
	);
	const headings = collectHeadings( blocks, range );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const blockProps = useBlockProps( {
		className: blockClassName( 'toc', uniqueId ),
	} );
	const props = { attributes, setAttributes };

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
						<PanelBody
							title={ __( 'Inhaltsverzeichnis', 'cf65-blocks' ) }
						>
							<ToggleControl
								__nextHasNoMarginBottom
								label={ __( 'Titel anzeigen', 'cf65-blocks' ) }
								checked={ showTitle !== false }
								onChange={ ( next ) =>
									setAttributes( { showTitle: next } )
								}
							/>
							<TextControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __( 'Titel', 'cf65-blocks' ) }
								help={ __(
									'Auch Bezeichnung für Screenreader, wenn der Titel ausgeblendet ist.',
									'cf65-blocks'
								) }
								value={ title ?? '' }
								onChange={ ( next ) =>
									setAttributes( { title: next } )
								}
							/>
							<SelectControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __( 'Von Ebene', 'cf65-blocks' ) }
								value={ String( range.min ) }
								options={ LEVEL_OPTIONS }
								onChange={ ( next ) =>
									setAttributes( {
										minLevel: Number( next ),
									} )
								}
							/>
							<SelectControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __( 'Bis Ebene', 'cf65-blocks' ) }
								value={ String( range.max ) }
								options={ LEVEL_OPTIONS }
								onChange={ ( next ) =>
									setAttributes( {
										maxLevel: Number( next ),
									} )
								}
							/>
							<ResponsiveLength
								{ ...props }
								attribute="indent"
								label={ __( 'Einzug je Ebene', 'cf65-blocks' ) }
							/>
							<ResponsiveLength
								{ ...props }
								attribute="itemGap"
								label={ __(
									'Abstand zwischen Einträgen',
									'cf65-blocks'
								) }
							/>
						</PanelBody>
					}
					style={
						<>
							<PartTypographyPanel
								{ ...props }
								title={ __( 'Titel', 'cf65-blocks' ) }
								part="title"
							/>
							<PartTypographyPanel
								{ ...props }
								title={ __( 'Einträge', 'cf65-blocks' ) }
								part="link"
							/>
							<ColorPanel
								title={ __( 'Farben', 'cf65-blocks' ) }
								colorSettings={ [
									color(
										'titleColor',
										__( 'Titel', 'cf65-blocks' )
									),
									{
										...color(
											'linkColor',
											__( 'Links', 'cf65-blocks' )
										),
										hover: color( 'linkHoverColor' ),
									},
								] }
							/>
						</>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<nav { ...blockProps }>
				{ showTitle !== false && (
					<div className="cf65-toc__title">{ title }</div>
				) }
				{ headings.length === 0 ? (
					<p className="cf65-toc__empty">
						{ __(
							'Noch keine passenden Überschriften. Das Verzeichnis füllt sich automatisch.',
							'cf65-blocks'
						) }
					</p>
				) : (
					<ul className="cf65-toc__list">
						{ headings.map( ( heading ) => (
							<li
								key={ heading.clientId }
								style={ {
									marginInlineStart: `calc(var(--cf65-toc-indent) * ${
										heading.level - range.min
									})`,
								} }
							>
								<a
									href={ `#block-${ heading.clientId }` }
									onClick={ ( event ) =>
										event.preventDefault()
									}
								>
									{ heading.text }
								</a>
							</li>
						) ) }
					</ul>
				) }
			</nav>
		</>
	);
}
