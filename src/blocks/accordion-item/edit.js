/**
 * Editor: statt `<details>`/`<summary>` normale Elemente – sonst würde die
 * Leertaste im Titel den Eintrag zuklappen. Der Inhalt ist sichtbar, wenn
 * der Eintrag (oder ein Block darin) ausgewählt ist oder er standardmässig
 * geöffnet ist.
 */
import {
	InspectorControls,
	RichText,
	store as blockEditorStore,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { PanelBody, ToggleControl } from '@wordpress/components';
import { useSelect } from '@wordpress/data';
import { __ } from '@wordpress/i18n';

import InspectorTabs from '../../components/inspector-tabs';
import { safeTitleLevel, useContextLevel } from '../../components/title-level';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import { IconSlot } from '../../icons/library';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';
import { CONTENT_CLASS, SUMMARY_CLASS, TITLE_CLASS } from './save';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;
const TEMPLATE = [ [ 'cf65/text' ] ];

export default function Edit( {
	attributes,
	setAttributes,
	clientId,
	context,
	isSelected,
} ) {
	const { uniqueId, title, level, open } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );
	useContextLevel( context[ 'cf65/accordionLevel' ], level, setAttributes );

	const hasSelectedInner = useSelect(
		( select ) =>
			select( blockEditorStore ).hasSelectedInnerBlock( clientId, true ),
		[ clientId ]
	);
	const expanded = open || isSelected || hasSelectedInner;

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const blockProps = useBlockProps( {
		className: [
			blockClassName( 'accordion-item', uniqueId ),
			expanded ? 'is-open' : null,
		]
			.filter( Boolean )
			.join( ' ' ),
	} );
	const innerBlocksProps = useInnerBlocksProps(
		{ className: CONTENT_CLASS, hidden: ! expanded },
		{ template: TEMPLATE, templateLock: false }
	);

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<PanelBody title={ __( 'Eintrag', 'cf65-blocks' ) }>
							<ToggleControl
								__nextHasNoMarginBottom
								label={ __(
									'Beim Laden geöffnet',
									'cf65-blocks'
								) }
								help={ __(
									'Bei „Immer nur einen Eintrag öffnen“ bleibt nur der erste geöffnete Eintrag offen.',
									'cf65-blocks'
								) }
								checked={ !! open }
								onChange={ ( next ) =>
									setAttributes( { open: next } )
								}
							/>
						</PanelBody>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<div { ...blockProps }>
				<div className={ SUMMARY_CLASS }>
					<RichText
						identifier="title"
						tagName={ `h${ safeTitleLevel( level ) }` }
						className={ TITLE_CLASS }
						value={ title }
						allowedFormats={ [
							'core/bold',
							'core/italic',
							'cf65/dynamic',
						] }
						onChange={ ( next ) =>
							setAttributes( { title: next } )
						}
						placeholder={ __( 'Titel …', 'cf65-blocks' ) }
					/>
					<IconSlot
						preview={ context[ 'cf65/accordionIcon' ] }
						edit
					/>
				</div>
				<div { ...innerBlocksProps } />
			</div>
		</>
	);
}
