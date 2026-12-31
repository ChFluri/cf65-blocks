/**
 * Editor: die Innenblöcke in derselben waagrechten Spur wie im Frontend.
 */
import {
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import ColorPanel from '../../components/color-panel';
import InspectorTabs from '../../components/inspector-tabs';
import ResponsiveLength from '../../components/responsive-length';
import { withPanels } from '../../extensions/panels/definitions';
import { useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';
import { scrollerClassName, TRACK_CLASS } from './save';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;
const TEMPLATE = [ 1, 2, 3, 4 ].map( () => [ 'cf65/card' ] );

const SNAP_OPTIONS = [
	{ label: __( 'Am Anfang', 'cf65-blocks' ), value: '' },
	{ label: __( 'In der Mitte', 'cf65-blocks' ), value: 'center' },
	{ label: __( 'Frei (kein Einrasten)', 'cf65-blocks' ), value: 'none' },
];

const SCROLLBAR_OPTIONS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{ label: __( 'Schmal', 'cf65-blocks' ), value: 'thin' },
	{ label: __( 'Ausgeblendet', 'cf65-blocks' ), value: 'none' },
];

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { uniqueId } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const blockProps = useBlockProps( {
		className: scrollerClassName( attributes ),
	} );
	const innerBlocksProps = useInnerBlocksProps(
		{ className: TRACK_CLASS },
		{ template: TEMPLATE, orientation: 'horizontal' }
	);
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
						<PanelBody title={ __( 'Scroller', 'cf65-blocks' ) }>
							<TextControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __( 'Bezeichnung', 'cf65-blocks' ) }
								help={ __(
									'Für Screenreader, z. B. „Neue Produkte“.',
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
								help={ __(
									'Erscheinen nur, wenn der Inhalt breiter ist als der Bereich.',
									'cf65-blocks'
								) }
								checked={ !! attributes.showArrows }
								onChange={ ( next ) =>
									setAttributes( { showArrows: next } )
								}
							/>
							<ResponsiveLength
								{ ...props }
								attribute="itemWidth"
								label={ __(
									'Breite je Element',
									'cf65-blocks'
								) }
							/>
							<ResponsiveLength
								{ ...props }
								attribute="gap"
								label={ __( 'Abstand', 'cf65-blocks' ) }
							/>
							<SelectControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __( 'Einrasten', 'cf65-blocks' ) }
								value={ attributes.snap ?? '' }
								options={ SNAP_OPTIONS }
								onChange={ ( next ) =>
									setAttributes( { snap: next || undefined } )
								}
							/>
							<SelectControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __( 'Scrollbalken', 'cf65-blocks' ) }
								help={
									attributes.scrollbar === 'none' &&
									! attributes.showArrows
										? __(
												'Ohne Scrollbalken und ohne Pfeile ist kaum zu erkennen, dass der Bereich scrollt.',
												'cf65-blocks'
											)
										: undefined
								}
								value={ attributes.scrollbar ?? '' }
								options={ SCROLLBAR_OPTIONS }
								onChange={ ( next ) =>
									setAttributes( {
										scrollbar: next || undefined,
									} )
								}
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
									'textColor',
									__( 'Text', 'cf65-blocks' )
								),
							] }
						/>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<div { ...blockProps }>
				<div { ...innerBlocksProps } />
			</div>
		</>
	);
}
