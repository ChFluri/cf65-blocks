import {
	InspectorControls,
	store as blockEditorStore,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { createBlock } from '@wordpress/blocks';
import { Button, PanelBody, RangeControl } from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import { __ } from '@wordpress/i18n';

import { verticalIcons } from '../../components/control-icons';
import InspectorTabs from '../../components/inspector-tabs';
import LengthControl from '../../components/length-control';
import { HORIZONTAL_OPTIONS, spreadOptions } from '../../components/options';
import ResponsiveControl from '../../components/responsive-control';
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

/** Breiten des Themes als Variablen (styles.scss). */
const THEME_WIDTHS = [
	[ 'var(--cf65-content-size)', __( 'Theme normal', 'cf65-blocks' ) ],
	[ 'var(--cf65-wide-size)', __( 'Theme weit', 'cf65-blocks' ) ],
];

/**
 * Maximale Breite des Inhalts, frei oder wie im Theme.
 *
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Control.
 */
function ContentWidth( { attributes, setAttributes } ) {
	const label = __( 'Maximale Inhaltsbreite', 'cf65-blocks' );
	return (
		<ResponsiveControl
			label={ label }
			value={ attributes.contentWidth }
			onChange={ ( next ) => setAttributes( { contentWidth: next } ) }
		>
			{ ( value, onChange, inherited ) => (
				<>
					<LengthControl
						label={ label }
						value={ value }
						onChange={ onChange }
						inherited={ inherited }
						maxPx={ 1600 }
					/>
					<div className="cf65-segments cf65-segments--below">
						{ THEME_WIDTHS.map( ( [ width, text ] ) => (
							<Button
								key={ width }
								isPressed={ value === width }
								onClick={ () =>
									onChange(
										value === width ? undefined : width
									)
								}
							>
								{ text }
							</Button>
						) ) }
					</div>
					<p className="components-base-control__help">
						{ __(
							'Für Abschnitte in weiter oder voller Breite: Der Hintergrund bleibt breit, die Spalten werden schmaler.',
							'cf65-blocks'
						) }
					</p>
				</>
			) }
		</ResponsiveControl>
	);
}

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
