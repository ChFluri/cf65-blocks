/**
 * Einstellungsseite „Einstellungen → cf65 Blocks“.
 */
import apiFetch from '@wordpress/api-fetch';
import {
	Button,
	Notice,
	Spinner,
	TabPanel,
	ToggleControl,
} from '@wordpress/components';
import { createRoot, useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

import BlockCssTab from './block-css-tab';
import ColorsTab from './colors-tab';
import ConvertTab from './convert-tab';
import FontAwesomeSettings from './fontawesome-settings';
import IconsTab from './icons-tab';
import RolesTab from './roles-tab';
import TransferTab from './transfer-tab';
import TypographyTab from './typography-tab';
import './settings.scss';

const PATH = '/cf65-blocks/v1/settings';

const TABS = [
	{ name: 'colors', title: __( 'Farben', 'cf65-blocks' ) },
	{ name: 'typography', title: __( 'Typografie', 'cf65-blocks' ) },
	{ name: 'icons', title: __( 'Icons', 'cf65-blocks' ) },
	{ name: 'blockCss', title: __( 'Block-CSS', 'cf65-blocks' ) },
	{ name: 'roles', title: __( 'Rollen', 'cf65-blocks' ) },
	{ name: 'general', title: __( 'Allgemein', 'cf65-blocks' ) },
	{ name: 'convert', title: __( 'Umwandeln', 'cf65-blocks' ) },
	{ name: 'transfer', title: __( 'Import/Export', 'cf65-blocks' ) },
];

/**
 * @param {Object}                 props
 * @param {Object}                 props.data     Daten.
 * @param {(next: Object) => void} props.onChange Setter (Teil-Daten).
 * @return {Element} Tab „Allgemein“.
 */
function GeneralTab( { data, onChange } ) {
	const option = ( key, label, help ) => (
		<ToggleControl
			__nextHasNoMarginBottom
			label={ label }
			help={ help }
			checked={ data.options[ key ] }
			onChange={ ( next ) =>
				onChange( { options: { ...data.options, [ key ]: next } } )
			}
		/>
	);
	return (
		<div className="cf65-settings__toggles">
			{ option(
				'autoRecovery',
				__(
					'Ungültige cf65-Blöcke automatisch reparieren',
					'cf65-blocks'
				),
				__( 'Beim Öffnen im Editor, ohne Datenverlust.', 'cf65-blocks' )
			) }
			{ option(
				'coreConditions',
				__( 'Bedingte Anzeige auch für andere Blöcke', 'cf65-blocks' ),
				__(
					'Ausgeschaltet werden Bedingungen an WordPress-Blöcken ignoriert: Dort ausgeblendete Inhalte sind dann für alle sichtbar.',
					'cf65-blocks'
				)
			) }
			<ToggleControl
				__nextHasNoMarginBottom
				label={ __( 'Debug-Modus', 'cf65-blocks' ) }
				help={
					data.debugForced
						? __(
								'In wp-config.php eingeschaltet (CF65_BLOCKS_DEBUG).',
								'cf65-blocks'
							)
						: __(
								'Misst die Ausgabezeit der Blöcke; nur für Administratoren sichtbar.',
								'cf65-blocks'
							)
				}
				disabled={ data.debugForced }
				checked={ data.debugForced || data.debug }
				onChange={ ( next ) => onChange( { debug: next } ) }
			/>
		</div>
	);
}

function App() {
	const [ data, setData ] = useState( null );
	const [ dirty, setDirty ] = useState( false );
	const [ saving, setSaving ] = useState( false );
	const [ notice, setNotice ] = useState( null );

	useEffect( () => {
		apiFetch( { path: PATH } )
			.then( setData )
			.catch( ( { message } ) =>
				setNotice( { status: 'error', message } )
			);
	}, [] );

	useEffect( () => {
		if ( ! dirty ) {
			return undefined;
		}
		const warn = ( event ) => event.preventDefault();
		window.addEventListener( 'beforeunload', warn );
		return () => window.removeEventListener( 'beforeunload', warn );
	}, [ dirty ] );

	const change = ( changes ) => {
		setData( ( current ) => ( { ...current, ...changes } ) );
		setDirty( true );
		setNotice( null );
	};
	const changeGlobal = ( changes ) =>
		change( { global: { ...data.global, ...changes } } );

	const save = async () => {
		setSaving( true );
		try {
			const { global, options, debug, roles, blockCss, canCss } = data;
			setData(
				await apiFetch( {
					path: PATH,
					method: 'POST',
					data: {
						global,
						options,
						debug,
						roles,
						// Ohne Berechtigung ignoriert der Server das Feld ohnehin.
						...( canCss ? { blockCss } : {} ),
					},
				} )
			);
			setDirty( false );
			setNotice( {
				status: 'success',
				message: __( 'Einstellungen gespeichert.', 'cf65-blocks' ),
			} );
		} catch ( { message } ) {
			setNotice( { status: 'error', message } );
		}
		setSaving( false );
	};

	const imported = ( settings, { messages } ) => {
		setData( settings );
		setDirty( false );
		setNotice( {
			status: messages.length ? 'warning' : 'success',
			message: [
				__( 'Einstellungen importiert.', 'cf65-blocks' ),
				...messages,
			].join( ' ' ),
		} );
	};

	const tab = ( { name } ) => (
		<div className="cf65-settings__tab">
			{ name === 'colors' && (
				<ColorsTab
					colors={ data.global.colors }
					onChange={ ( colors ) => changeGlobal( { colors } ) }
				/>
			) }
			{ name === 'typography' && (
				<TypographyTab
					typography={ data.global.typography }
					colors={ data.global.colors }
					fonts={ data.fonts }
					onChange={ ( typography ) =>
						changeGlobal( { typography } )
					}
				/>
			) }
			{ name === 'icons' && (
				<>
					<IconsTab
						icons={ data.icons }
						onChange={ ( update ) =>
							setData( ( current ) => ( {
								...current,
								icons: update( current.icons ),
							} ) )
						}
					/>
					<FontAwesomeSettings
						status={ data.fontAwesome }
						onChange={ ( fontAwesome ) =>
							setData( ( current ) => ( {
								...current,
								fontAwesome,
							} ) )
						}
					/>
				</>
			) }
			{ name === 'roles' && (
				<RolesTab
					roles={ data.roles }
					roleList={ data.roleList }
					blockList={ data.blockList }
					onChange={ ( roles ) => change( { roles } ) }
				/>
			) }
			{ name === 'blockCss' && (
				<BlockCssTab
					blockCss={ data.blockCss }
					blocks={ data.cssBlocks }
					canEdit={ data.canCss }
					onChange={ ( blockCss ) => change( { blockCss } ) }
				/>
			) }
			{ name === 'general' && (
				<GeneralTab data={ data } onChange={ change } />
			) }
			{ name === 'convert' && (
				<ConvertTab
					icons={ data.icons }
					onIcons={ ( icons ) =>
						setData( ( current ) => ( { ...current, icons } ) )
					}
				/>
			) }
			{ name === 'transfer' && (
				<TransferTab
					areas={ data.areas }
					canCss={ data.canCss }
					dirty={ dirty }
					onImported={ imported }
				/>
			) }
		</div>
	);

	return (
		<>
			{ notice && (
				<Notice
					status={ notice.status }
					onRemove={ () => setNotice( null ) }
				>
					{ notice.message }
				</Notice>
			) }
			{ ! data && ! notice && <Spinner /> }
			{ data && (
				<>
					<fieldset
						className="cf65-settings__body"
						disabled={ saving }
					>
						<TabPanel tabs={ TABS }>{ tab }</TabPanel>
					</fieldset>
					<Button
						variant="primary"
						isBusy={ saving }
						disabled={ saving || ! dirty }
						onClick={ save }
					>
						{ __( 'Speichern', 'cf65-blocks' ) }
					</Button>
				</>
			) }
		</>
	);
}

const root = document.getElementById( 'cf65-blocks-settings' );
if ( root ) {
	createRoot( root ).render( <App /> );
}
