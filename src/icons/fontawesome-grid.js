/**
 * Reiter „Font Awesome“ der Icon-Auswahl.
 */
import apiFetch from '@wordpress/api-fetch';
import { Button, Notice, SelectControl, Spinner } from '@wordpress/components';
import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

import { addRequest, FA_STYLES, registerIcon, searchPath } from './fontawesome';
import { IconShapes } from './svg';

/** Wartezeit nach dem Tippen, bevor gesucht wird (ms). */
const DELAY = 400;

/**
 * @param {Object}                 props
 * @param {string}                 props.term     Suchbegriff.
 * @param {(name: string) => void} props.onSelect Gewähltes Icon (Name).
 * @return {Element} Inhalt des Reiters.
 */
export default function FontAwesomeGrid( { term, onSelect } ) {
	const [ styleKey, setStyleKey ] = useState( FA_STYLES[ 0 ].key );
	const [ result, setResult ] = useState( null );
	const [ page, setPage ] = useState( 1 );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( null );

	useEffect( () => {
		setPage( 1 );
	}, [ term, styleKey ] );

	useEffect( () => {
		const path = searchPath( term, styleKey, page );
		if ( ! path ) {
			setResult( null );
			return undefined;
		}
		let active = true;
		const timer = setTimeout(
			async () => {
				setBusy( true );
				setError( null );
				try {
					const next = await apiFetch( { path } );
					if ( active ) {
						setResult( ( current ) =>
							page > 1 && current
								? {
										...next,
										icons: [
											...current.icons,
											...next.icons,
										],
									}
								: next
						);
					}
				} catch ( { message } ) {
					if ( active ) {
						setError( message );
					}
				}
				if ( active ) {
					setBusy( false );
				}
			},
			page > 1 ? 0 : DELAY
		);
		return () => {
			active = false;
			clearTimeout( timer );
		};
	}, [ term, styleKey, page ] );

	const pick = async ( id ) => {
		setBusy( true );
		setError( null );
		try {
			const { name, icon } = await apiFetch( addRequest( id, styleKey ) );
			registerIcon( name, icon );
			onSelect( name );
		} catch ( { message } ) {
			setError( message );
			setBusy( false );
		}
	};

	return (
		<div className="cf65-icon-picker__fontawesome">
			<SelectControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ __( 'Stil', 'cf65-blocks' ) }
				value={ styleKey }
				options={ FA_STYLES.map( ( { key, label } ) => ( {
					value: key,
					label,
				} ) ) }
				onChange={ setStyleKey }
			/>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			{ ! searchPath( term, styleKey ) && (
				<p className="cf65-icon-picker__empty">
					{ __(
						'Suchbegriff eingeben (englisch, z. B. „house“).',
						'cf65-blocks'
					) }
				</p>
			) }
			{ result && ! result.icons.length && ! busy && (
				<p className="cf65-icon-picker__empty">
					{ __(
						'Keine Icons in diesem Stil gefunden. Pro-Stile erfordern den passenden Zugang.',
						'cf65-blocks'
					) }
				</p>
			) }
			{ result && result.icons.length > 0 && (
				<div className="cf65-icon-picker__grid">
					{ result.icons.map( ( { id, label, icon } ) => (
						<Button
							key={ id }
							className="cf65-icon-picker__item"
							label={ label }
							showTooltip
							disabled={ busy }
							onClick={ () => pick( id ) }
						>
							<IconShapes icon={ { ...icon, t: 'f' } } />
						</Button>
					) ) }
				</div>
			) }
			{ busy && <Spinner /> }
			{ result && ! busy && result.page < result.pages && (
				<Button
					variant="secondary"
					size="small"
					onClick={ () => setPage( result.page + 1 ) }
				>
					{ __( 'Mehr anzeigen', 'cf65-blocks' ) }
				</Button>
			) }
		</div>
	);
}
