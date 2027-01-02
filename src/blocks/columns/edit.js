import {
	InspectorControls,
	store as blockEditorStore,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { createBlock } from '@wordpress/blocks';
import { PanelBody, RangeControl, ToggleControl } from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import { __ } from '@wordpress/i18n';

import { verticalIcons } from '../../components/control-icons';
import ContentWidth from '../../components/content-width';
import InspectorTabs from '../../components/inspector-tabs';
import { HORIZONTAL_OPTIONS, spreadOptions } from '../../components/options';
import ResponsiveLength from '../../components/responsive-length';
import ResponsiveSelect from '../../components/responsive-select';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import { withPanels } from '../../extensions/panels/definitions';
import metadata from './block.json';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;
const ALLOWED_BLOCKS = [ 'cf65/column' ];
const TEMPLATE = [ [ 'cf65/column' ], [ 'cf65/column' ] ];
const MAX_COLUMNS = 6;

const ALIGN_OPTIONS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{
		label: __( 'Oben', 'cf65-blocks' ),
		value: 'flex-start',
		icon: verticalIcons.start,
	},
	{
		label: __( 'Mitte', 'cf65-blocks' ),
		value: 'center',
		icon: verticalIcons.center,
	},
	{
		label: __( 'Unten', 'cf65-blocks' ),
		value: 'flex-end',
		icon: verticalIcons.end,
	},
	{
		label: __( 'Gleich hoch', 'cf65-blocks' ),
		value: 'stretch',
		icon: verticalIcons.stretch,
	},
];

const STANDARD = { label: __( 'Standard', 'cf65-blocks' ), value: '' };

const PER_ROW_OPTIONS = [
	STANDARD,
	...[ '1', '2', '3', '4', '5', '6' ].map( ( value ) => ( {
		label: value,
		value,
	} ) ),
];

const WRAP_OPTIONS = [
	STANDARD,
	{ label: __( 'Nie umbrechen', 'cf65-blocks' ), value: 'nowrap' },
	{ label: __( 'Wenn der Platz fehlt', 'cf65-blocks' ), value: 'wrap' },
];

const JUSTIFY_OPTIONS = [
	...HORIZONTAL_OPTIONS,
	...spreadOptions( 'horizontal' ),
];

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { uniqueId } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );

	const innerBlocks = useSelect(
		( select ) => select( blockEditorStore ).getBlocks( clientId ),
		[ clientId ]
	);
	const { replaceInnerBlocks } = useDispatch( blockEditorStore );

	/**
	 * Spaltenzahl ändern: leere Spalten anhängen bzw. die letzten entfernen
	 * (wie core/columns).
	 *
	 * @param {number} count Gewünschte Anzahl.
	 */
	const setColumnCount = ( count ) => {
		const added = Array.from(
			{ length: Math.max( 0, count - innerBlocks.length ) },
			() => createBlock( 'cf65/column' )
		);
		replaceInnerBlocks(
			clientId,
			[ ...innerBlocks.slice( 0, count ), ...added ],
			false
		);
	};

	const blockProps = useBlockProps( {
		className: blockClassName( 'columns', uniqueId ),
	} );
	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		allowedBlocks: ALLOWED_BLOCKS,
		template: TEMPLATE,
		orientation: 'horizontal',
		renderAppender: false,
	} );
	const props = { attributes, setAttributes };

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<PanelBody title={ __( 'Spalten', 'cf65-blocks' ) }>
							<RangeControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __( 'Anzahl', 'cf65-blocks' ) }
								min={ 1 }
								max={ Math.max(
									MAX_COLUMNS,
									innerBlocks.length
								) }
								value={ innerBlocks.length }
								onChange={ ( next ) =>
									next && setColumnCount( next )
								}
								help={ __(
									'Beim Verringern werden die letzten Spalten samt Inhalt entfernt.',
									'cf65-blocks'
								) }
							/>
							<ResponsiveSelect
								{ ...props }
								attribute="perRow"
								label={ __(
									'Spalten pro Zeile',
									'cf65-blocks'
								) }
								options={ PER_ROW_OPTIONS }
							/>
							<ResponsiveSelect
								{ ...props }
								attribute="wrap"
								label={ __( 'Umbruch', 'cf65-blocks' ) }
								options={ WRAP_OPTIONS }
							/>
							<ResponsiveLength
								{ ...props }
								attribute="gap"
								label={ __( 'Abstand', 'cf65-blocks' ) }
							/>
							<ResponsiveLength
								{ ...props }
								attribute="rowGap"
								label={ __(
									'Abstand der Zeilen',
									'cf65-blocks'
								) }
							/>
							<ToggleControl
								__nextHasNoMarginBottom
								label={ __(
									'Abstand in die Breiten einrechnen',
									'cf65-blocks'
								) }
								help={ __(
									'Zwei halbe Spalten passen dann samt Abstand in eine Zeile.',
									'cf65-blocks'
								) }
								checked={ attributes.gapMode === 'include' }
								onChange={ ( checked ) =>
									setAttributes( {
										gapMode: checked
											? 'include'
											: undefined,
									} )
								}
							/>
							<ContentWidth { ...props } />
							<ResponsiveLength
								{ ...props }
								attribute="minHeight"
								label={ __( 'Mindesthöhe', 'cf65-blocks' ) }
							/>
							<ResponsiveSelect
								{ ...props }
								attribute="verticalAlign"
								label={ __(
									'Vertikale Ausrichtung',
									'cf65-blocks'
								) }
								options={ ALIGN_OPTIONS }
							/>
							<ResponsiveSelect
								{ ...props }
								attribute="justifyContent"
								label={ __(
									'Waagrechte Ausrichtung',
									'cf65-blocks'
								) }
								options={ JUSTIFY_OPTIONS }
							/>
							<p className="components-base-control__help">
								{ __(
									'Waagrecht wirkt nur, wenn die Spalten nicht die ganze Breite füllen.',
									'cf65-blocks'
								) }
							</p>
						</PanelBody>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<div { ...innerBlocksProps } />
		</>
	);
}
