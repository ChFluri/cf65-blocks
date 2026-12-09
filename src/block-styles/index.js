/**
 * Editor-Erweiterung: Block-Stile (Panel im Tab „Style“) und „Stile kopieren /
 * einfügen“ (Block-Werkzeugleiste) für cf65-Blöcke mit `uniqueId`.
 */
import { BlockControls } from '@wordpress/block-editor';
import { getBlockType } from '@wordpress/blocks';
import { ToolbarDropdownMenu } from '@wordpress/components';
import { createHigherOrderComponent } from '@wordpress/compose';
import { useDispatch } from '@wordpress/data';
import { addFilter } from '@wordpress/hooks';
import { __ } from '@wordpress/i18n';
import { store as noticesStore } from '@wordpress/notices';

import { StyleTopPanels } from '../components/inspector-tabs';
import { isPanelHidden } from '../editor/roles';
import { blockPanels } from '../extensions/panels/definitions';
import { copyStyles, pasteStyles } from './attributes';
import BlockStylePanel from './panel';
import { registerStore } from './store';

/** Schlüssel im Browser-Speicher (gilt über Beiträge und Tabs hinweg). */
const CLIPBOARD = 'cf65BlocksStyles';

/**
 * @param {Object}                  props
 * @param {string}                  props.name          Blockname.
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Werkzeugleiste.
 */
function CopyPasteMenu( { name, attributes, setAttributes } ) {
	const { createSuccessNotice, createWarningNotice } =
		useDispatch( noticesStore );
	const type = getBlockType( name );
	const snackbar = { type: 'snackbar' };

	const copy = () => {
		try {
			window.localStorage.setItem(
				CLIPBOARD,
				JSON.stringify( copyStyles( type, attributes ) )
			);
			createSuccessNotice(
				__( 'Stile kopiert.', 'cf65-blocks' ),
				snackbar
			);
		} catch {
			createWarningNotice(
				__(
					'Der Browser erlaubt das Kopieren nicht (Speicher gesperrt).',
					'cf65-blocks'
				),
				snackbar
			);
		}
	};
	const paste = () => {
		let next = null;
		try {
			next = pasteStyles(
				type,
				JSON.parse( window.localStorage.getItem( CLIPBOARD ) )
			);
		} catch {
			// Nichts oder Unlesbares im Speicher: wie „nichts zum Einfügen“.
		}
		if ( next ) {
			setAttributes( next );
			createSuccessNotice(
				__( 'Stile eingefügt.', 'cf65-blocks' ),
				snackbar
			);
		} else {
			createWarningNotice(
				__( 'Keine passenden Stile zum Einfügen.', 'cf65-blocks' ),
				snackbar
			);
		}
	};

	return (
		<BlockControls group="other">
			<ToolbarDropdownMenu
				icon="admin-appearance"
				label={ __( 'Stile kopieren und einfügen', 'cf65-blocks' ) }
				controls={ [
					{
						title: __( 'Stile kopieren', 'cf65-blocks' ),
						icon: 'admin-page',
						onClick: copy,
					},
					{
						title: __( 'Stile einfügen', 'cf65-blocks' ),
						icon: 'clipboard',
						onClick: paste,
					},
				] }
			/>
		</BlockControls>
	);
}

const withBlockStyles = createHigherOrderComponent(
	( BlockEdit ) => ( props ) => {
		const { name, isSelected, attributes, setAttributes, clientId } = props;
		if (
			! isSelected ||
			isPanelHidden( 'blockStyles' ) ||
			! blockPanels( getBlockType( name ) ).includes( 'blockStyle' )
		) {
			return <BlockEdit { ...props } />;
		}
		const styleProps = { name, attributes, setAttributes };
		return (
			<>
				<BlockEdit { ...props } />
				<CopyPasteMenu { ...styleProps } />
				<StyleTopPanels.Fill>
					<BlockStylePanel key={ clientId } { ...styleProps } />
				</StyleTopPanels.Fill>
			</>
		);
	},
	'withCf65BlockStyles'
);

/**
 * Registriert Store und Filter (einmal, im Editor-Skript).
 */
export function registerBlockStyles() {
	registerStore( window.cf65BlocksStyles?.styles ?? [] );
	addFilter(
		'editor.BlockEdit',
		'cf65-blocks/block-styles',
		withBlockStyles
	);
}
