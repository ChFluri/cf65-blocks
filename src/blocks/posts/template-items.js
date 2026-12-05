/**
 * Editor des Item-Templates (wie core/post-template): Für jeden Beitrag der
 * Abfrage erscheint das Template mit dessen `postId`/`postType` im
 * Block-Kontext. Bearbeitbar ist der aktive Eintrag; die übrigen sind
 * Vorschauen, ein Klick macht sie aktiv.
 */
import {
	BlockContextProvider,
	// Wie core/post-template; ohne diese API keine Vorschau mit Kontext.
	// eslint-disable-next-line @wordpress/no-unsafe-wp-apis
	__experimentalUseBlockPreview as useBlockPreview,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { memo, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

const ITEM_CLASS = 'cf65-posts__item';

function ActiveItem() {
	const innerBlocksProps = useInnerBlocksProps(
		{ className: ITEM_CLASS },
		{ __unstableDisableLayoutClassNames: true }
	);
	return <li { ...innerBlocksProps } />;
}

function PreviewItem( { blocks, isHidden, onActivate } ) {
	const props = useBlockPreview( {
		blocks,
		props: { className: ITEM_CLASS },
	} );
	return (
		<li
			{ ...props }
			tabIndex={ 0 }
			// eslint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role
			role="button"
			aria-label={ __( 'Diesen Eintrag bearbeiten', 'cf65-blocks' ) }
			style={ { display: isHidden ? 'none' : undefined } }
			onClick={ onActivate }
			onKeyDown={ ( event ) => {
				if ( event.key === 'Enter' || event.key === ' ' ) {
					event.preventDefault();
					onActivate();
				}
			} }
		/>
	);
}

const MemoPreviewItem = memo( PreviewItem );

/**
 * @param {Object}                            props
 * @param {Array<{id: number, type: string}>} props.items  Beiträge.
 * @param {Array}                             props.blocks Template-Blöcke.
 * @return {Element} Einträge.
 */
export default function TemplateItems( { items, blocks } ) {
	const [ activeId, setActiveId ] = useState( null );
	const active = items.some( ( item ) => item.id === activeId )
		? activeId
		: items[ 0 ]?.id;

	return items.map( ( item ) => (
		<BlockContextProvider
			key={ item.id }
			value={ { postId: item.id, postType: item.type } }
		>
			{ item.id === active ? <ActiveItem /> : null }
			<MemoPreviewItem
				blocks={ blocks }
				isHidden={ item.id === active }
				onActivate={ () => setActiveId( item.id ) }
			/>
		</BlockContextProvider>
	) );
}

/**
 * Ohne Beiträge: ein bearbeitbarer Eintrag ohne Beitrag im Kontext.
 *
 * @return {Element} Eintrag.
 */
export function EmptyTemplateItem() {
	return <ActiveItem />;
}
