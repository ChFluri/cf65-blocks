/**
 * Verbindung zu Font Awesome (Tab „Icons“, UMSETZPLAN E21). Der API-Token
 * geht nur an den Server und kommt nie zurück; wirkt sofort.
 */
import apiFetch from '@wordpress/api-fetch';
import {
	Button,
	ExternalLink,
	Notice,
	TextControl,
} from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

const PATH = '/cf65-blocks/v1/fontawesome/connect';

/**
 * @param {Object}                 props
 * @param {Object}                 props.status   `{connected, pro, scopes}`.
 * @param {(next: Object) => void} props.onChange Neuer Status.
 * @return {Element} Abschnitt.
 */
export default function FontAwesomeSettings( { status, onChange } ) {
	const [ token, setToken ] = useState( '' );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( null );

	const send = async ( value ) => {
		setBusy( true );
		setError( null );
		try {
			onChange(
				await apiFetch( {
					path: PATH,
					method: 'POST',
					data: { token: value },
				} )
			);
			setToken( '' );
		} catch ( { message } ) {
			setError( message );
		}
		setBusy( false );
	};

	return (
		<div className="cf65-settings__fontawesome">
			<h2>{ __( 'Font Awesome', 'cf65-blocks' ) }</h2>
			<p>
				{ __(
					'Mit einem API-Token Ihres Font-Awesome-Kontos lassen sich Icons im Editor suchen. Gewählte Icons werden als eigene Icons gespeichert; auf der Website wird nichts von Font Awesome geladen. Pro-Icons erfordern den Scope „svg_icons_pro“, den Font Awesome auf Anfrage freischaltet.',
					'cf65-blocks'
				) }{ ' ' }
				<ExternalLink href="https://fontawesome.com/account#api-tokens">
					{ __( 'API-Tokens im Konto', 'cf65-blocks' ) }
				</ExternalLink>
			</p>
			{ error && (
				<Notice status="error" onRemove={ () => setError( null ) }>
					{ error }
				</Notice>
			) }
			{ status.connected ? (
				<>
					<Notice
						status={ status.pro ? 'success' : 'info' }
						isDismissible={ false }
					>
						{ status.pro
							? __(
									'Verbunden: Free- und Pro-Icons verfügbar.',
									'cf65-blocks'
								)
							: __(
									'Verbunden: nur Free-Icons verfügbar (Scope „svg_icons_pro“ fehlt).',
									'cf65-blocks'
								) }
					</Notice>
					<Button
						variant="secondary"
						isDestructive
						isBusy={ busy }
						disabled={ busy }
						onClick={ () => send( '' ) }
					>
						{ __( 'Verbindung trennen', 'cf65-blocks' ) }
					</Button>
				</>
			) : (
				<div className="cf65-settings__add">
					<TextControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						type="password"
						autoComplete="off"
						label={ __( 'API-Token', 'cf65-blocks' ) }
						value={ token }
						onChange={ setToken }
					/>
					<Button
						variant="secondary"
						__next40pxDefaultSize
						isBusy={ busy }
						disabled={ busy || ! token.trim() }
						onClick={ () => send( token ) }
					>
						{ __( 'Verbinden', 'cf65-blocks' ) }
					</Button>
				</div>
			) }
		</div>
	);
}
