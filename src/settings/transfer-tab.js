/**
 * Tab „Import/Export“ (UMSETZPLAN E20): alle cf65-Einstellungen als
 * JSON-Datei, Bereiche wählbar.
 */
import apiFetch from '@wordpress/api-fetch';
import {
	Button,
	CheckboxControl,
	FormFileUpload,
	Notice,
} from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { addQueryArgs } from '@wordpress/url';

import { exportFileName, readExport } from './transfer';

const LABELS = {
	global: __( 'Farben und Typografie', 'cf65-blocks' ),
	styles: __( 'Block-Stile', 'cf65-blocks' ),
	icons: __( 'Eigene Icons', 'cf65-blocks' ),
	roles: __( 'Rollen', 'cf65-blocks' ),
	blockCss: __( 'Block-CSS', 'cf65-blocks' ),
	options: __( 'Allgemein', 'cf65-blocks' ),
};

const ERRORS = {
	json: __( 'Die Datei ist kein gültiges JSON.', 'cf65-blocks' ),
	format: __( 'Die Datei ist kein Export von cf65 Blocks.', 'cf65-blocks' ),
	version: __(
		'Die Datei stammt aus einer neueren Version von cf65 Blocks. Bitte zuerst das Plugin aktualisieren.',
		'cf65-blocks'
	),
	empty: __( 'Die Datei enthält keine Einstellungen.', 'cf65-blocks' ),
};

/**
 * Bereiche zum Ankreuzen.
 *
 * @param {Object}                   props
 * @param {string[]}                 props.areas    Angebotene Bereiche.
 * @param {string[]}                 props.checked  Gewählte Bereiche.
 * @param {string[]}                 [props.locked] Nicht wählbar.
 * @param {(next: string[]) => void} props.onChange Setter.
 * @return {Element} Liste.
 */
function AreaChecks( { areas, checked, locked = [], onChange } ) {
	return (
		<div className="cf65-settings__checks">
			{ areas.map( ( area ) => (
				<CheckboxControl
					key={ area }
					__nextHasNoMarginBottom
					label={ LABELS[ area ] ?? area }
					disabled={ locked.includes( area ) }
					checked={
						checked.includes( area ) && ! locked.includes( area )
					}
					onChange={ ( next ) =>
						onChange(
							areas.filter( ( item ) =>
								item === area ? next : checked.includes( item )
							)
						)
					}
				/>
			) ) }
		</div>
	);
}

/**
 * Löst den Download einer Datei aus.
 *
 * @param {Object} data Inhalt.
 */
function download( data ) {
	const url = URL.createObjectURL(
		new window.Blob( [ JSON.stringify( data, null, 2 ) ], {
			type: 'application/json',
		} )
	);
	const link = document.createElement( 'a' );
	link.href = url;
	link.download = exportFileName( new Date() );
	document.body.append( link );
	link.click();
	link.remove();
	URL.revokeObjectURL( url );
}

/**
 * @param {Object}                                     props
 * @param {string[]}                                   props.areas      Alle Bereiche.
 * @param {boolean}                                    props.canCss     `unfiltered_html`.
 * @param {boolean}                                    props.dirty      Ungespeicherte Änderungen.
 * @param {(settings: Object, report: Object) => void} props.onImported Nach dem Import.
 * @return {Element} Tab.
 */
export default function TransferTab( { areas, canCss, dirty, onImported } ) {
	const [ exportAreas, setExportAreas ] = useState( areas );
	const [ upload, setUpload ] = useState( null );
	const [ importAreas, setImportAreas ] = useState( [] );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( null );
	const locked = canCss ? [] : [ 'blockCss' ];

	const runExport = async () => {
		setBusy( true );
		setError( null );
		try {
			download(
				await apiFetch( {
					path: addQueryArgs( '/cf65-blocks/v1/settings/export', {
						areas: exportAreas,
					} ),
				} )
			);
		} catch ( { message } ) {
			setError( message );
		}
		setBusy( false );
	};

	const choose = async ( event ) => {
		const [ file ] = event.target.files;
		event.target.value = '';
		setError( null );
		setUpload( null );
		if ( ! file ) {
			return;
		}
		const result = readExport( await file.text(), areas );
		if ( result.error ) {
			setError( ERRORS[ result.error ] );
			return;
		}
		setUpload( { ...result, name: file.name } );
		setImportAreas(
			result.areas.filter( ( area ) => ! locked.includes( area ) )
		);
	};

	const runImport = async () => {
		setBusy( true );
		setError( null );
		try {
			const { report, settings } = await apiFetch( {
				path: '/cf65-blocks/v1/settings/import',
				method: 'POST',
				data: {
					file: upload.file,
					areas: importAreas.filter(
						( area ) => ! locked.includes( area )
					),
				},
			} );
			setUpload( null );
			onImported( settings, report );
		} catch ( { message } ) {
			setError( message );
		}
		setBusy( false );
	};

	return (
		<>
			{ error && (
				<Notice status="error" onRemove={ () => setError( null ) }>
					{ error }
				</Notice>
			) }
			<h2>{ __( 'Exportieren', 'cf65-blocks' ) }</h2>
			<p>
				{ __(
					'Speichert die gewählten Einstellungen in einer JSON-Datei, z. B. für eine andere Website. Gespeichert wird der zuletzt gesicherte Stand.',
					'cf65-blocks'
				) }
			</p>
			<AreaChecks
				areas={ areas }
				checked={ exportAreas }
				onChange={ setExportAreas }
			/>
			<Button
				variant="secondary"
				isBusy={ busy }
				disabled={ busy || ! exportAreas.length }
				onClick={ runExport }
			>
				{ __( 'Datei herunterladen', 'cf65-blocks' ) }
			</Button>

			<h2>{ __( 'Importieren', 'cf65-blocks' ) }</h2>
			<p>
				{ __(
					'Jeder gewählte Bereich wird vollständig durch den Inhalt der Datei ersetzt. Alle Werte werden dabei neu geprüft; Ungültiges entfällt.',
					'cf65-blocks'
				) }
			</p>
			{ dirty ? (
				<Notice status="warning" isDismissible={ false }>
					{ __(
						'Bitte zuerst die Änderungen speichern.',
						'cf65-blocks'
					) }
				</Notice>
			) : (
				<FormFileUpload
					accept=".json,application/json"
					onChange={ choose }
					render={ ( { openFileDialog } ) => (
						<Button
							variant="secondary"
							disabled={ busy }
							onClick={ openFileDialog }
						>
							{ __( 'Datei wählen …', 'cf65-blocks' ) }
						</Button>
					) }
				/>
			) }
			{ upload && ! dirty && (
				<div className="cf65-settings__import">
					<p>
						{ sprintf(
							/* translators: %s: Dateiname. */
							__( 'Bereiche aus „%s“:', 'cf65-blocks' ),
							upload.name
						) }
					</p>
					<AreaChecks
						areas={ upload.areas }
						checked={ importAreas }
						locked={ locked }
						onChange={ setImportAreas }
					/>
					{ upload.areas.includes( 'blockCss' ) && ! canCss && (
						<Notice status="info" isDismissible={ false }>
							{ __(
								'Block-CSS kann nur mit der Berechtigung „unfiltered_html“ importiert werden.',
								'cf65-blocks'
							) }
						</Notice>
					) }
					<Button
						variant="primary"
						isBusy={ busy }
						disabled={ busy || ! importAreas.length }
						onClick={ runImport }
					>
						{ __( 'Importieren und ersetzen', 'cf65-blocks' ) }
					</Button>
				</div>
			) }
		</>
	);
}
