/**
 * Menüpunkt „Stackable-Blöcke umwandeln“ im Optionen-Menü des Editors.
 *
 * Wandelt die Stackable-Blöcke des geöffneten Beitrags um. Gespeichert wird
 * erst mit dem Beitrag; bis dahin lässt sich die Umwandlung rückgängig machen.
 */
import { serialize } from '@wordpress/blocks';
import { Button, Modal, Notice } from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import { PluginMoreMenuItem, store as editorStore } from '@wordpress/editor';
import { useMemo, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { store as noticesStore } from '@wordpress/notices';
import { registerPlugin } from '@wordpress/plugins';

import { analyse, buildBlocks, hasStackable } from './build';
import { noteText, renameIcons, saveIcons } from './shared';

/**
 * @param {Object}     props
 * @param {() => void} props.onClose Schliesst den Dialog.
 * @return {Element} Dialog.
 */
function ConvertModal( { onClose } ) {
	const blocks = useSelect(
		( select ) => select( editorStore ).getEditorBlocks(),
		[]
	);
	const { resetEditorBlocks } = useDispatch( editorStore );
	const { createSuccessNotice } = useDispatch( noticesStore );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( null );

	// Pro oberstem Block: Blöcke ohne Stackable bleiben dieselben Objekte.
	const results = useMemo(
		() =>
			blocks.map( ( block ) => {
				const markup = serialize( [ block ] );
				return hasStackable( markup )
					? { block, ...analyse( markup ) }
					: { block };
			} ),
		[ blocks ]
	);
	const count = results.reduce(
		( sum, item ) => sum + ( item.count ?? 0 ),
		0
	);
	const notes = [
		...new Set(
			results.flatMap( ( item ) => ( item.notes ?? [] ).map( noteText ) )
		),
	];
	const canUseCss = window.cf65BlocksConfig?.customCss !== false;

	const convert = async () => {
		setBusy( true );
		setError( null );
		try {
			const names = await saveIcons(
				Object.assign( {}, ...results.map( ( item ) => item.icons ) )
			);
			resetEditorBlocks(
				results.flatMap( ( { block, nodes, count: found } ) =>
					found
						? buildBlocks( renameIcons( nodes, names ) )
						: [ block ]
				)
			);
			createSuccessNotice(
				sprintf(
					/* translators: %d: Anzahl Blöcke. */
					_n(
						'%d Stackable-Block umgewandelt. Bitte prüfen und speichern.',
						'%d Stackable-Blöcke umgewandelt. Bitte prüfen und speichern.',
						count,
						'cf65-blocks'
					),
					count
				),
				{ type: 'snackbar' }
			);
			onClose();
		} catch ( { message } ) {
			setError( message );
			setBusy( false );
		}
	};

	return (
		<Modal
			title={ __( 'Stackable-Blöcke umwandeln', 'cf65-blocks' ) }
			onRequestClose={ onClose }
			size="medium"
		>
			<p>
				{ count
					? sprintf(
							/* translators: %d: Anzahl Blöcke. */
							_n(
								'%d Stackable-Block wird durch cf65-Blöcke ersetzt.',
								'%d Stackable-Blöcke werden durch cf65-Blöcke ersetzt.',
								count,
								'cf65-blocks'
							),
							count
						)
					: __(
							'Dieser Inhalt enthält keine Stackable-Blöcke, die sich umwandeln lassen.',
							'cf65-blocks'
						) }
			</p>
			{ count > 0 && ! canUseCss && (
				<Notice status="warning" isDismissible={ false }>
					{ __(
						'Mit deinem Konto geht beim Speichern eigenes CSS verloren, das für einen Teil der Gestaltung nötig ist. Am besten wandelt ein Administrator diesen Inhalt um.',
						'cf65-blocks'
					) }
				</Notice>
			) }
			{ notes.length > 0 && (
				<>
					<p>{ __( 'Bitte danach prüfen:', 'cf65-blocks' ) }</p>
					<ul className="cf65-convert__notes">
						{ notes.map( ( note ) => (
							<li key={ note }>{ note }</li>
						) ) }
					</ul>
				</>
			) }
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ sprintf(
						/* translators: %s: Fehlermeldung. */
						__(
							'Die Icons konnten nicht gespeichert werden, der Inhalt ist unverändert: %s',
							'cf65-blocks'
						),
						error
					) }
				</Notice>
			) }
			<div className="cf65-convert__actions">
				<Button
					__next40pxDefaultSize
					variant="tertiary"
					onClick={ onClose }
				>
					{ __( 'Abbrechen', 'cf65-blocks' ) }
				</Button>
				<Button
					__next40pxDefaultSize
					variant="primary"
					onClick={ convert }
					isBusy={ busy }
					disabled={ busy || ! count }
					accessibleWhenDisabled
				>
					{ __( 'Umwandeln', 'cf65-blocks' ) }
				</Button>
			</div>
		</Modal>
	);
}

function ConvertPlugin() {
	const [ isOpen, setOpen ] = useState( false );
	return (
		<>
			<PluginMoreMenuItem onClick={ () => setOpen( true ) }>
				{ __( 'Stackable-Blöcke umwandeln', 'cf65-blocks' ) }
			</PluginMoreMenuItem>
			{ isOpen && <ConvertModal onClose={ () => setOpen( false ) } /> }
		</>
	);
}

export const registerConverter = () =>
	registerPlugin( 'cf65-convert', { icon: null, render: ConvertPlugin } );
