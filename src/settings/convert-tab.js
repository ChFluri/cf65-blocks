/**
 * Tab „Umwandeln“: Stackable-Blöcke in allen Inhalten auf einmal ersetzen.
 * Umgewandelt wird hier im Browser, Inhalt für Inhalt; der Server legt vor
 * dem Speichern eine Sicherung an (includes/Convert/RestController).
 */
import apiFetch from '@wordpress/api-fetch';
import * as blocksApi from '@wordpress/blocks';
import {
	Button,
	CheckboxControl,
	Notice,
	Spinner,
} from '@wordpress/components';
import { useEffect, useRef, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';

import { registerDefinitions } from '../blocks/definitions';
import { analyse, buildMarkup } from '../convert/build';
import { noteText, renameIcons, saveIcons } from '../convert/shared';

const PATH = '/cf65-blocks/v1/convert';

/** So viele Inhalte werden beim Suchen gleichzeitig geladen. */
const PARALLEL = 4;

/**
 * Inhalt laden und auswerten.
 *
 * @param {number} id Inhalt.
 * @return {Promise<Object>} Ergebnis von `analyse()` mit Prüfsumme.
 */
async function load( id ) {
	const { content, hash } = await apiFetch( { path: `${ PATH }/${ id }` } );
	return { ...analyse( content ), hash };
}

/**
 * @param {Object}                  props
 * @param {Object}                  props.icons   Eigene Icons.
 * @param {(icons: Object) => void} props.onIcons Meldet neue Icons.
 * @return {Element} Tab.
 */
export default function ConvertTab( { icons, onIcons } ) {
	const [ list, setList ] = useState( null );
	const [ info, setInfo ] = useState( {} );
	const [ excluded, setExcluded ] = useState( [] );
	const [ progress, setProgress ] = useState( null );
	const [ error, setError ] = useState( null );
	const [ confirmed, setConfirmed ] = useState( false );
	const running = useRef( true );

	const patchInfo = ( id, next ) =>
		setInfo( ( current ) => ( { ...current, [ id ]: next } ) );
	const patchItem = ( item ) =>
		setList( ( current ) => ( {
			...current,
			items: current.items.map( ( old ) =>
				old.id === item.id ? item : old
			),
		} ) );

	const inspect = async ( { id } ) => {
		try {
			const { count, notes } = await load( id );
			patchInfo( id, {
				count,
				notes: [ ...new Set( notes.map( noteText ) ) ],
			} );
		} catch ( { message } ) {
			patchInfo( id, { count: 0, error: message } );
		}
	};

	const search = async () => {
		setList( null );
		setInfo( {} );
		setError( null );
		try {
			const result = await apiFetch( { path: PATH } );
			if ( ! running.current ) {
				return;
			}
			setList( result );
			const queue = result.items.filter( ( { stackable } ) => stackable );
			const worker = async () => {
				while ( running.current && queue.length ) {
					await inspect( queue.shift() );
				}
			};
			await Promise.all( Array.from( { length: PARALLEL }, worker ) );
		} catch ( { message } ) {
			setError( message );
		}
	};

	useEffect( () => {
		running.current = true;
		registerDefinitions( blocksApi );
		search();
		return () => {
			running.current = false;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps -- nur beim Öffnen des Tabs.
	}, [] );

	const busy = progress !== null;
	useEffect( () => {
		if ( ! busy ) {
			return undefined;
		}
		const warn = ( event ) => event.preventDefault();
		window.addEventListener( 'beforeunload', warn );
		return () => window.removeEventListener( 'beforeunload', warn );
	}, [ busy ] );

	/**
	 * Führt eine Aktion nacheinander für mehrere Inhalte aus. Fehler stehen
	 * in der Zeile und halten die übrigen nicht auf.
	 *
	 * @param {Object[]}                          items  Inhalte.
	 * @param {(item: Object) => Promise<Object>} action Liefert die neue Zeile.
	 */
	const run = async ( items, action ) => {
		for ( const [ index, item ] of items.entries() ) {
			// Beim Wechsel des Tabs nach dem laufenden Inhalt aufhören.
			if ( ! running.current ) {
				return;
			}
			setProgress( { done: index, total: items.length } );
			try {
				const next = await action( item );
				patchItem( next );
				if ( next.stackable ) {
					await inspect( next );
				} else {
					patchInfo( item.id, undefined );
				}
			} catch ( { message, code } ) {
				patchInfo( item.id, {
					...info[ item.id ],
					error: message,
					edited: code === 'cf65_edited',
				} );
			}
		}
		setProgress( null );
		setConfirmed( false );
	};

	const convert = async ( { id } ) => {
		const { nodes, icons: needed, hash } = await load( id );
		const names = await saveIcons( needed );
		return apiFetch( {
			path: `${ PATH }/${ id }`,
			method: 'POST',
			data: {
				content: buildMarkup( renameIcons( nodes, names ) ),
				hash,
			},
		} );
	};
	const restore =
		( force ) =>
		( { id } ) =>
			apiFetch( {
				path: `${ PATH }/${ id }/restore`,
				method: 'POST',
				data: { force },
			} );

	const convertAll = async () => {
		// Vorhandene Icons nicht nochmals speichern.
		window.cf65BlocksIcons = {
			...icons,
			...( window.cf65BlocksIcons ?? {} ),
		};
		await run( chosen, convert );
		onIcons( window.cf65BlocksIcons );
	};

	if ( ! list ) {
		return error ? (
			<Notice status="error" isDismissible={ false }>
				{ error }
			</Notice>
		) : (
			<Spinner />
		);
	}

	const open = list.items.filter( ( { stackable } ) => stackable );
	const pending = open.some( ( { id } ) => ! info[ id ] );
	const ready = open.filter( ( { id } ) => info[ id ]?.count > 0 );
	const chosen = ready.filter( ( { id } ) => ! excluded.includes( id ) );
	const done = list.items.filter(
		( { converted, stackable } ) => converted && ! stackable
	);
	const toggle = ( id, on ) =>
		setExcluded( ( current ) =>
			on ? current.filter( ( old ) => old !== id ) : [ ...current, id ]
		);

	const status = ( item ) => {
		const state = info[ item.id ];
		if ( item.stackable && ! state ) {
			return <Spinner />;
		}
		return (
			<>
				{ item.converted && (
					<strong>{ __( 'Umgewandelt', 'cf65-blocks' ) } </strong>
				) }
				{ item.stackable &&
					( state.count
						? sprintf(
								/* translators: %d: Anzahl Blöcke. */
								_n(
									'%d Stackable-Block',
									'%d Stackable-Blöcke',
									state.count,
									'cf65-blocks'
								),
								state.count
							)
						: ! state.error &&
							__(
								'Nur Blöcke, die noch nicht unterstützt sind.',
								'cf65-blocks'
							) ) }
				{ state?.error && (
					<Notice status="error" isDismissible={ false }>
						{ state.error }
					</Notice>
				) }
				{ state?.notes?.length > 0 && (
					<details>
						<summary>
							{ __( 'Danach prüfen', 'cf65-blocks' ) }
						</summary>
						<ul>
							{ state.notes.map( ( note ) => (
								<li key={ note }>{ note }</li>
							) ) }
						</ul>
					</details>
				) }
				{ item.converted && (
					<p>
						<Button
							variant="link"
							isDestructive={ state?.edited }
							disabled={ busy || ! list.canSave }
							onClick={ () =>
								run(
									[ item ],
									restore( state?.edited === true )
								)
							}
						>
							{ state?.edited
								? __( 'Trotzdem zurücksetzen', 'cf65-blocks' )
								: __( 'Zurücksetzen', 'cf65-blocks' ) }
						</Button>
					</p>
				) }
			</>
		);
	};

	return (
		<div className="cf65-settings__convert">
			<p>
				{ __(
					'Ersetzt die Stackable-Blöcke in allen gewählten Inhalten durch cf65-Blöcke. Die Änderung ist sofort auf der Website sichtbar. Zu jedem Inhalt bleibt eine Sicherung, mit der er sich einzeln zurücksetzen lässt.',
					'cf65-blocks'
				) }
			</p>
			{ ! list.canSave && (
				<Notice status="warning" isDismissible={ false }>
					{ __(
						'Dein Konto darf kein ungefiltertes HTML speichern. Die Umwandlung muss ein Konto mit dieser Berechtigung ausführen.',
						'cf65-blocks'
					) }
				</Notice>
			) }
			{ list.widgets && (
				<Notice status="info" isDismissible={ false }>
					{ __(
						'Auch Widgets enthalten Stackable-Blöcke. Diese bitte unter Design → Widgets von Hand ersetzen.',
						'cf65-blocks'
					) }
				</Notice>
			) }
			{ ! list.items.length && (
				<p>
					{ __(
						'Kein Inhalt enthält Stackable-Blöcke.',
						'cf65-blocks'
					) }
				</p>
			) }
			{ open.length > 0 && (
				<>
					<CheckboxControl
						__nextHasNoMarginBottom
						label={ __(
							'Ich habe eine Sicherung der Website angelegt.',
							'cf65-blocks'
						) }
						checked={ confirmed }
						disabled={ busy }
						onChange={ setConfirmed }
					/>
					<div className="cf65-settings__convert-actions">
						<Button
							__next40pxDefaultSize
							variant="primary"
							isBusy={ busy }
							disabled={
								busy ||
								pending ||
								! confirmed ||
								! chosen.length ||
								! list.canSave
							}
							onClick={ convertAll }
						>
							{ sprintf(
								/* translators: %d: Anzahl Inhalte. */
								_n(
									'%d Inhalt umwandeln',
									'%d Inhalte umwandeln',
									chosen.length,
									'cf65-blocks'
								),
								chosen.length
							) }
						</Button>
						<Button
							__next40pxDefaultSize
							variant="tertiary"
							disabled={ busy || pending }
							onClick={ search }
						>
							{ __( 'Neu suchen', 'cf65-blocks' ) }
						</Button>
					</div>
				</>
			) }
			<p role="status">
				{ busy &&
					sprintf(
						/* translators: 1: aktueller Inhalt, 2: Anzahl Inhalte. */
						__(
							'Inhalt %1$d von %2$d – bitte die Seite offen lassen.',
							'cf65-blocks'
						),
						progress.done + 1,
						progress.total
					) }
				{ ! busy &&
					done.length > 0 &&
					sprintf(
						/* translators: %d: Anzahl Inhalte. */
						_n(
							'%d Inhalt ist umgewandelt.',
							'%d Inhalte sind umgewandelt.',
							done.length,
							'cf65-blocks'
						),
						done.length
					) }
			</p>
			{ list.items.length > 0 && (
				<table className="widefat striped">
					<thead>
						<tr>
							<th>
								<CheckboxControl
									__nextHasNoMarginBottom
									aria-label={ __(
										'Alle wählen',
										'cf65-blocks'
									) }
									checked={
										chosen.length > 0 &&
										chosen.length === ready.length
									}
									indeterminate={
										chosen.length > 0 &&
										chosen.length < ready.length
									}
									disabled={ busy || ! ready.length }
									onChange={ ( on ) =>
										setExcluded(
											on
												? []
												: ready.map( ( { id } ) => id )
										)
									}
								/>
							</th>
							<th>{ __( 'Inhalt', 'cf65-blocks' ) }</th>
							<th>{ __( 'Art', 'cf65-blocks' ) }</th>
							<th>{ __( 'Stand', 'cf65-blocks' ) }</th>
						</tr>
					</thead>
					<tbody>
						{ list.items.map( ( item ) => {
							const title =
								item.title ||
								sprintf(
									/* translators: %d: ID des Inhalts. */
									__( 'Ohne Titel (%d)', 'cf65-blocks' ),
									item.id
								);
							return (
								<tr key={ item.id }>
									<td>
										<CheckboxControl
											__nextHasNoMarginBottom
											aria-label={ title }
											checked={ chosen.includes( item ) }
											disabled={
												busy || ! ready.includes( item )
											}
											onChange={ ( on ) =>
												toggle( item.id, on )
											}
										/>
									</td>
									<td>
										<a
											href={ item.edit }
											target="_blank"
											rel="noopener noreferrer"
										>
											{ title }
										</a>
										{ item.view && (
											<>
												{ ' · ' }
												<a
													href={ item.view }
													target="_blank"
													rel="noopener noreferrer"
												>
													{ __(
														'Ansehen',
														'cf65-blocks'
													) }
												</a>
											</>
										) }
									</td>
									<td>
										{ [ item.type, item.status ]
											.filter( Boolean )
											.join( ', ' ) }
									</td>
									<td>{ status( item ) }</td>
								</tr>
							);
						} ) }
					</tbody>
				</table>
			) }
		</div>
	);
}
