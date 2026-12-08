/**
 * Panel „Eigenes CSS“ (Tab „Erweitert“) und Live-Vorschau im Editor.
 */
import { getBlockType } from '@wordpress/blocks';
import {
	Button,
	Notice,
	PanelBody,
	TextareaControl,
} from '@wordpress/components';
import { useEffect, useMemo, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

import {
	appendRule,
	ATTRIBUTE,
	blockSelectors,
	convertCss,
} from './custom-css';

/** So viele ignorierte Stellen zeigt der Hinweis höchstens. */
const MAX_SHOWN = 5;

/**
 * Darf der Benutzer eigenes CSS ändern? Nur für die Anzeige; durchgesetzt
 * wird es beim Speichern (CapabilityGuard).
 *
 * @return {boolean} Erlaubt.
 */
const canEdit = () => window.cf65BlocksConfig?.customCss === true;

/**
 * Live-Vorschau.
 *
 * @param {Object} props
 * @param {Object} props.attributes Attribute.
 * @return {Element|null} Style-Element.
 */
export function CustomCssStyle( { attributes } ) {
	const { uniqueId } = attributes;
	const input = attributes[ ATTRIBUTE ];
	const css = useMemo(
		() => convertCss( uniqueId, input ).css,
		[ uniqueId, input ]
	);
	return css ? <style>{ css }</style> : null;
}

/**
 * Hinweis auf Teile, die nicht ausgegeben werden.
 *
 * @param {Object} props
 * @param {Object} props.attributes Attribute.
 * @return {Element|null} Hinweis.
 */
function IgnoredNotice( { attributes } ) {
	const { ignored, invalid } = convertCss(
		attributes.uniqueId,
		attributes[ ATTRIBUTE ]
	);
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
 * Text des Felds, sofort aktualisiert. Panels im Slot rendern verzögert; ein
 * direkt an das Attribut gebundenes Feld würde beim Tippen mitten im Text
 * die Schreibmarke ans Ende setzen.
 *
 * @param {string}                 value    Wert des Attributs.
 * @param {(next: string) => void} onChange Setter des Attributs.
 * @return {[string, (next: string) => void]} Text und Setter.
 */
function useDraft( value, onChange ) {
	const [ draft, setDraft ] = useState( value );
	const sent = useRef( [] );
	useEffect( () => {
		// Eigene Änderungen kommen verspätet zurück; alles andere stammt von
		// aussen (z. B. Rückgängig).
		const index = sent.current.indexOf( value );
		sent.current = index < 0 ? [] : sent.current.slice( index + 1 );
		if ( index < 0 ) {
			setDraft( value );
		}
	}, [ value ] );
	return [
		draft,
		( next ) => {
			sent.current.push( next );
			setDraft( next );
			onChange( next );
		},
	];
}

/**
 * @param {Object}                  props
 * @param {string}                  props.name          Blockname.
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element|null} Panel.
 */
export function CustomCssPanel( { name, attributes, setAttributes } ) {
	const textarea = useRef();
	const value = attributes[ ATTRIBUTE ] ?? '';
	const [ draft, setDraft ] = useDraft( value, ( next ) =>
		setAttributes( { [ ATTRIBUTE ]: next === '' ? undefined : next } )
	);
	const [ caret, setCaret ] = useState( null );

	// Nach dem Einfügen einer Regel direkt zwischen den Klammern schreiben.
	useEffect( () => {
		if ( caret !== null && textarea.current ) {
			textarea.current.focus();
			textarea.current.setSelectionRange( caret, caret );
			setCaret( null );
		}
	}, [ caret ] );

	const editable = canEdit();
	if ( ! editable && ! value ) {
		return null;
	}
	const insert = ( selector ) => {
		const next = appendRule( draft, selector );
		setDraft( next.css );
		setCaret( next.caret );
	};
	const selectors = [
		{ label: __( 'Ganzer Block', 'cf65-blocks' ), selector: '&' },
		...blockSelectors( getBlockType( name ) ),
	];

	return (
		<PanelBody
			title={ __( 'Eigenes CSS', 'cf65-blocks' ) }
			initialOpen={ false }
			className="cf65-custom-css"
		>
			{ editable ? (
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
					<TextareaControl
						__nextHasNoMarginBottom
						ref={ textarea }
						label={ __( 'CSS', 'cf65-blocks' ) }
						help={ __(
							'Gilt nur für diesen Block. & steht für den Block selbst.',
							'cf65-blocks'
						) }
						rows={ 10 }
						spellCheck={ false }
						value={ draft }
						onChange={ setDraft }
					/>
					<IgnoredNotice attributes={ attributes } />
				</>
			) : (
				<Notice status="info" isDismissible={ false }>
					{ __(
						'Dieser Block hat eigenes CSS. Es bleibt beim Speichern erhalten; zum Ändern fehlt die Berechtigung.',
						'cf65-blocks'
					) }
				</Notice>
			) }
		</PanelBody>
	);
}
