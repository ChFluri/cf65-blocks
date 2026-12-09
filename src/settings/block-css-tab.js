/**
 * Tab „Block-CSS“ (Block CSS Customizer, UMSETZPLAN E20): eigenes CSS pro
 * Blocktyp, gleiche Regeln wie das eigene CSS am Block.
 */
import {
	Button,
	Notice,
	SelectControl,
	TextareaControl,
} from '@wordpress/components';
import { useEffect, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

import { appendRule, convertScopedCss } from '../advanced/custom-css';
import { blockScope, setBlockCss } from './transfer';

/** So viele ignorierte Stellen zeigt der Hinweis höchstens. */
const MAX_SHOWN = 5;

/**
 * @param {Object} props
 * @param {string} props.scope Selektor des Blocktyps.
 * @param {string} props.css   Eingabe.
 * @return {Element|null} Hinweis auf Teile, die nicht ausgegeben werden.
 */
function IgnoredNotice( { scope, css } ) {
	const { ignored, invalid } = convertScopedCss( scope, css );
	if ( ! invalid && ! ignored.length ) {
		return null;
	}
	return (
		<Notice status="warning" isDismissible={ false }>
			{ invalid
				? __(
						'Das CSS ist zu lang oder enthält unzulässige Zeichen und wird nicht ausgegeben.',
						'cf65-blocks'
					)
				: __(
						'Unvollständig oder nicht erlaubt, wird nicht ausgegeben:',
						'cf65-blocks'
					) }
			{ ignored.slice( 0, MAX_SHOWN ).map( ( text, index ) => (
				<p key={ index } className="cf65-custom-css__ignored">
					<code>
						{ text.length > 80
							? `${ text.slice( 0, 80 ) }…`
							: text }
					</code>
				</p>
			) ) }
		</Notice>
	);
}

/**
 * @param {Object}                 props
 * @param {Object}                 props.blockCss CSS pro Blockname.
 * @param {Array}                  props.blocks   Blöcke `{name, title, selectors}`.
 * @param {boolean}                props.canEdit  `unfiltered_html`.
 * @param {(next: Object) => void} props.onChange Setter.
 * @return {Element} Tab.
 */
export default function BlockCssTab( { blockCss, blocks, canEdit, onChange } ) {
	const [ name, setName ] = useState( blocks[ 0 ]?.name ?? '' );
	const [ caret, setCaret ] = useState( null );
	const textarea = useRef();

	// Nach dem Einfügen einer Regel direkt zwischen den Klammern schreiben.
	useEffect( () => {
		if ( caret !== null && textarea.current ) {
			textarea.current.focus();
			textarea.current.setSelectionRange( caret, caret );
			setCaret( null );
		}
	}, [ caret ] );

	const block = blocks.find( ( item ) => item.name === name );
	if ( ! block ) {
		return null;
	}
	const css = blockCss[ name ] ?? '';
	const scope = blockScope( name );
	const set = ( next ) => onChange( setBlockCss( blockCss, name, next ) );
	const selectors = [
		{ label: __( 'Ganzer Block', 'cf65-blocks' ), selector: '&' },
		...Object.entries( block.selectors ?? {} ).map(
			( [ label, selector ] ) => ( { label, selector } )
		),
	];
	const insert = ( selector ) => {
		const next = appendRule( css, selector );
		set( next.css );
		setCaret( next.caret );
	};

	return (
		<>
			<p>
				{ __(
					'Gilt für alle Blöcke dieses Typs auf der ganzen Website und wird nur auf Seiten geladen, auf denen der Block vorkommt. Einstellungen und eigenes CSS am einzelnen Block haben Vorrang. Erlaubt sind dieselben Regeln wie beim eigenen CSS am Block.',
					'cf65-blocks'
				) }
			</p>
			{ ! canEdit && (
				<Notice status="info" isDismissible={ false }>
					{ __(
						'Zum Ändern fehlt die Berechtigung „unfiltered_html“. Vorhandenes CSS bleibt beim Speichern erhalten.',
						'cf65-blocks'
					) }
				</Notice>
			) }
			<SelectControl
				__nextHasNoMarginBottom
				__next40pxDefaultSize
				label={ __( 'Block', 'cf65-blocks' ) }
				value={ name }
				options={ blocks.map( ( item ) => ( {
					value: item.name,
					label: blockCss[ item.name ]
						? sprintf(
								/* translators: %s: Name des Blocks. */
								__( '%s (mit CSS)', 'cf65-blocks' ),
								item.title
							)
						: item.title,
				} ) ) }
				onChange={ setName }
			/>
			{ canEdit && (
				<>
					<p>
						{ __(
							'Klick fügt eine Regel für diesen Teil ein:',
							'cf65-blocks'
						) }
					</p>
					<div className="cf65-custom-css__selectors">
						{ selectors.map( ( { label, selector } ) => (
							<Button
								key={ label }
								variant="secondary"
								size="small"
								title={ selector }
								onClick={ () => insert( selector ) }
							>
								{ label }
							</Button>
						) ) }
					</div>
				</>
			) }
			<TextareaControl
				__nextHasNoMarginBottom
				ref={ textarea }
				className="cf65-settings__code"
				label={ __( 'CSS', 'cf65-blocks' ) }
				help={ sprintf(
					/* translators: %s: CSS-Klasse des Blocktyps. */
					__( '& steht für den Block selbst (%s).', 'cf65-blocks' ),
					scope
				) }
				rows={ 14 }
				spellCheck={ false }
				readOnly={ ! canEdit }
				value={ css }
				onChange={ set }
			/>
			<IgnoredNotice scope={ scope } css={ css } />
		</>
	);
}
