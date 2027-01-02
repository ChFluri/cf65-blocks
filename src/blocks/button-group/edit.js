import {
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { PanelBody } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import InspectorTabs from '../../components/inspector-tabs';
import { HORIZONTAL_OPTIONS } from '../../components/options';
import ResponsiveLength from '../../components/responsive-length';
import ResponsiveSelect from '../../components/responsive-select';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;
const TEMPLATE = [ [ 'cf65/button' ], [ 'cf65/button' ] ];

const DIRECTION_OPTIONS = [
	{ label: __( 'Standard (nebeneinander)', 'cf65-blocks' ), value: '' },
	{ label: __( 'Nebeneinander', 'cf65-blocks' ), value: 'row' },
	{ label: __( 'Untereinander', 'cf65-blocks' ), value: 'column' },
];

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { uniqueId } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const blockProps = useBlockProps( {
		className: blockClassName( 'button-group', uniqueId ),
	} );
	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		allowedBlocks: metadata.allowedBlocks,
		template: TEMPLATE,
		templateLock: false,
		orientation: 'horizontal',
	} );
	const props = { attributes, setAttributes };

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<PanelBody
							title={ __( 'Button-Gruppe', 'cf65-blocks' ) }
						>
							<ResponsiveSelect
								{ ...props }
								attribute="direction"
								label={ __( 'Anordnung', 'cf65-blocks' ) }
								options={ DIRECTION_OPTIONS }
							/>
							<ResponsiveSelect
								{ ...props }
								attribute="justify"
								label={ __( 'Position', 'cf65-blocks' ) }
								options={ HORIZONTAL_OPTIONS }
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
						</PanelBody>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<div { ...innerBlocksProps } />
		</>
	);
}
