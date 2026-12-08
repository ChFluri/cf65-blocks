/**
 * Panel „Block-Stil“ (oben im Tab „Style“).
 */
import apiFetch from '@wordpress/api-fetch';
import { getBlockType } from '@wordpress/blocks';
import {
	Button,
	Notice,
	PanelBody,
	SelectControl,
	TextControl,
} from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

import {
	ATTRIBUTE,
	cleared,
	mergeStyle,
	pick,
	STORE,
	styleAttributes,
} from './attributes';

const PATH = '/cf65-blocks/v1/block-styles';

const canManage = () => window.cf65BlocksStyles?.canManage === true;

/**
 * @param {Object}                  props
 * @param {string}                  props.name          Blockname.
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panel.
 */
export default function BlockStylePanel( { name, attributes, setAttributes } ) {
	const styles = useSelect(
		( select ) => select( STORE ).getStyles(),
		[]
	).filter( ( { block } ) => block === name );
	const { put, remove } = useDispatch( STORE );
	const [ styleName, setStyleName ] = useState( '' );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( null );

	const names = styleAttributes( getBlockType( name ) );
	const current = styles.find( ( { id } ) => id === attributes[ ATTRIBUTE ] );
	const own = pick( attributes, names );
	const hasOwn = Object.keys( own ).length > 0;
	// Was der Block gerade zeigt: Stil plus eigene Werte.
	const effective = pick( mergeStyle( own, current?.attributes ), names );

	const request = async ( options, done ) => {
		setBusy( true );
		setError( null );
		try {
			done( await apiFetch( options ) );
		} catch ( { message } ) {
			setError( message );
		}
		setBusy( false );
	};
	// Der Block folgt danach nur noch dem Stil.
	const follow = ( style ) => {
		put( style );
		setAttributes( { ...cleared( names ), [ ATTRIBUTE ]: style.id } );
	};

	const create = ( event ) => {
		event.preventDefault();
		const title = styleName.trim();
		if ( title ) {
			request(
				{
					path: PATH,
					method: 'POST',
					data: { block: name, name: title, attributes: effective },
				},
				( style ) => {
					follow( style );
					setStyleName( '' );
				}
			);
		}
	};
	const update = ( data, done ) =>
		request(
			{ path: `${ PATH }/${ current.id }`, method: 'POST', data },
			done
		);
	const rename = () => {
		// eslint-disable-next-line no-alert -- Kurze Eingabe, kein eigener Dialog nötig.
		const next = window.prompt(
			__( 'Neuer Name', 'cf65-blocks' ),
			current.name
		);
		if ( next?.trim() ) {
			update( { name: next.trim() }, put );
		}
	};
	const destroy = () => {
		const question = __(
			'Stil löschen? Alle Blöcke auf der Website, die ihn verwenden, verlieren dieses Aussehen.',
			'cf65-blocks'
		);
		// eslint-disable-next-line no-alert -- Bewusste Rückfrage.
		if ( window.confirm( question ) ) {
			request(
				{ path: `${ PATH }/${ current.id }`, method: 'DELETE' },
				() => {
					remove( current.id );
					setAttributes( { [ ATTRIBUTE ]: undefined } );
				}
			);
		}
	};

	const button = ( label, onClick, props ) => (
		<Button
			variant="secondary"
			size="small"
			disabled={ busy }
			onClick={ onClick }
			{ ...props }
		>
			{ label }
		</Button>
	);

	return (
		<PanelBody
			title={
				current
					? `${ __( 'Block-Stil', 'cf65-blocks' ) }: ${ current.name }`
					: __( 'Block-Stil', 'cf65-blocks' )
			}
			initialOpen={ false }
			className="cf65-block-style"
		>
			<SelectControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ __( 'Stil', 'cf65-blocks' ) }
				help={
					current &&
					hasOwn &&
					__(
						'Eigene Werte an diesem Block haben Vorrang vor dem Stil.',
						'cf65-blocks'
					)
				}
				value={ current?.id ?? '' }
				options={ [
					{ value: '', label: __( 'Keiner', 'cf65-blocks' ) },
					...styles.map( ( { id, name: label } ) => ( {
						value: id,
						label,
					} ) ),
				] }
				onChange={ ( id ) =>
					setAttributes( { [ ATTRIBUTE ]: id || undefined } )
				}
			/>
			{ current && (
				<div className="cf65-block-style__actions">
					{ hasOwn &&
						button(
							__( 'Eigene Werte entfernen', 'cf65-blocks' ),
							() => setAttributes( cleared( names ) )
						) }
					{ button( __( 'Vom Stil lösen', 'cf65-blocks' ), () =>
						setAttributes( {
							...effective,
							[ ATTRIBUTE ]: undefined,
						} )
					) }
					{ canManage() && (
						<>
							{ hasOwn &&
								button(
									__(
										'Stil überall aktualisieren',
										'cf65-blocks'
									),
									() =>
										update(
											{ attributes: effective },
											follow
										)
								) }
							{ button(
								__( 'Umbenennen', 'cf65-blocks' ),
								rename
							) }
							{ button(
								__( 'Stil löschen', 'cf65-blocks' ),
								destroy,
								{ isDestructive: true }
							) }
						</>
					) }
				</div>
			) }
			{ canManage() && Object.keys( effective ).length > 0 && (
				<form onSubmit={ create } className="cf65-block-style__new">
					<TextControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						label={ __(
							'Als neuen Stil speichern',
							'cf65-blocks'
						) }
						placeholder={ __( 'Name', 'cf65-blocks' ) }
						maxLength={ 60 }
						value={ styleName }
						onChange={ setStyleName }
					/>
					{ button(
						__( 'Stil speichern', 'cf65-blocks' ),
						undefined,
						{
							type: 'submit',
						}
					) }
				</form>
			) }
			{ error && (
				<Notice status="error" onRemove={ () => setError( null ) }>
					{ error }
				</Notice>
			) }
		</PanelBody>
	);
}
