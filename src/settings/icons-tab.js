/**
 * Tab „Icons“: eigene Icons hochladen und löschen (wirkt sofort).
 */
import apiFetch from '@wordpress/api-fetch';
import { Button, FormFileUpload, Notice } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

import { IconShapes } from '../icons/svg';

const PATH = '/cf65-blocks/v1/icons';

/** Wie SvgImporter::MAX_BYTES. */
const MAX_BYTES = 100000;

/**
 * @param {File} file Datei.
 * @return {Promise<Object>} Antwort des Servers.
 */
async function upload( file ) {
	if ( file.size > MAX_BYTES ) {
		throw new Error(
			__( 'Die Datei ist zu gross (höchstens 100 KB).', 'cf65-blocks' )
		);
	}
	const label = file.name
		.replace( /\.svg$/i, '' )
		.replace( /[-_]+/g, ' ' )
		.trim()
		.slice( 0, 60 );
	return apiFetch( {
		path: PATH,
		method: 'POST',
		data: { label, svg: await file.text() },
	} );
}

/**
 * @param {Object}                                      props
 * @param {Object}                                      props.icons    Icons nach Name.
 * @param {(update: (icons: Object) => Object) => void} props.onChange Ändert die Icons.
 * @return {Element} Tab.
 */
export default function IconsTab( { icons, onChange } ) {
	const [ busy, setBusy ] = useState( false );
	const [ notes, setNotes ] = useState( [] );

	const add = async ( files ) => {
		setBusy( true );
		const messages = [];
		for ( const file of files ) {
			try {
				const { name, icon, multicolor } = await upload( file );
				onChange( ( current ) => ( { ...current, [ name ]: icon } ) );
				if ( multicolor ) {
					messages.push( {
						status: 'warning',
						text: `${ file.name }: ${ __(
							'Das Icon ist mehrfarbig und wird einfarbig dargestellt. Bitte die Vorschau prüfen.',
							'cf65-blocks'
						) }`,
					} );
				}
			} catch ( { message } ) {
				messages.push( {
					status: 'error',
					text: `${ file.name }: ${ message }`,
				} );
			}
		}
		setNotes( messages );
		setBusy( false );
	};

	const remove = async ( name ) => {
		const question = __(
			'Icon löschen? Blöcke, die es verwenden, zeigen danach kein Icon mehr.',
			'cf65-blocks'
		);
		// eslint-disable-next-line no-alert -- Bewusste Rückfrage.
		if ( ! window.confirm( question ) ) {
			return;
		}
		try {
			await apiFetch( { path: `${ PATH }/${ name }`, method: 'DELETE' } );
			onChange( ( { [ name ]: removed, ...rest } ) => rest );
			setNotes( [] );
		} catch ( { message } ) {
			setNotes( [ { status: 'error', text: message } ] );
		}
	};

	return (
		<>
			<p>
				{ __(
					'Eigene SVG-Icons erscheinen in der Icon-Auswahl der Blöcke im Reiter „Eigene“. Sie sind einfarbig und übernehmen die Farbe des Blocks. Hochladen und Löschen wirken sofort.',
					'cf65-blocks'
				) }
			</p>
			{ notes.map( ( { status, text }, index ) => (
				<Notice key={ index } status={ status } isDismissible={ false }>
					{ text }
				</Notice>
			) ) }
			<FormFileUpload
				__next40pxDefaultSize
				accept=".svg,image/svg+xml"
				multiple
				variant="secondary"
				isBusy={ busy }
				disabled={ busy }
				onChange={ ( event ) => {
					add( [ ...event.target.files ] );
					// Dieselbe Datei erneut wählbar machen.
					event.target.value = '';
				} }
			>
				{ __( 'SVG-Dateien hochladen', 'cf65-blocks' ) }
			</FormFileUpload>
			<ul className="cf65-settings__icons">
				{ Object.entries( icons ).map( ( [ name, icon ] ) => (
					<li key={ name }>
						<IconShapes icon={ icon } />
						<span>{ icon.l }</span>
						<Button
							variant="tertiary"
							size="small"
							isDestructive
							aria-label={ `${ __( 'Löschen:', 'cf65-blocks' ) } ${
								icon.l
							}` }
							onClick={ () => remove( name ) }
						>
							{ __( 'Löschen', 'cf65-blocks' ) }
						</Button>
					</li>
				) ) }
			</ul>
		</>
	);
}
