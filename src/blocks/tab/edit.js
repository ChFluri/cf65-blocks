/**
 * Editor: nur der Inhalt; den Titel bearbeitet man in der Reiterleiste der
 * Tabs. Welcher Tab sichtbar ist, steuern die Tabs.
 */
import {
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';

import InspectorTabs from '../../components/inspector-tabs';
import { useContextLevel } from '../../components/title-level';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';
import { CONTENT_CLASS } from './save';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;
const TEMPLATE = [ [ 'cf65/text' ] ];

export default function Edit( {
	attributes,
	setAttributes,
	clientId,
	context,
} ) {
	const { uniqueId, level } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );
	useContextLevel( context[ 'cf65/tabsLevel' ], level, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const blockProps = useBlockProps( {
		className: blockClassName( 'tab', uniqueId ),
	} );
	const innerBlocksProps = useInnerBlocksProps(
		{ className: CONTENT_CLASS },
		{ template: TEMPLATE, templateLock: false }
	);

	return (
		<>
			<InspectorControls>
				<InspectorTabs />
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<div { ...blockProps }>
				<div { ...innerBlocksProps } />
			</div>
		</>
	);
}
