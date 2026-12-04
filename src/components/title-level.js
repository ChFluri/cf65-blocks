/**
 * Überschrift-Ebene der Titel von Accordion-Einträgen und Tabs.
 *
 * Der Elternblock wählt die Ebene (`titleLevel`) und gibt sie per
 * Block-Kontext weiter; jeder Eintrag speichert sie als eigenes Attribut
 * `level`, weil `save()` keinen Kontext kennt. `useContextLevel` gleicht
 * die beiden im Editor an (ohne eigenen Undo-Schritt).
 */
import { store as blockEditorStore } from '@wordpress/block-editor';
import { SelectControl } from '@wordpress/components';
import { useDispatch } from '@wordpress/data';
import { useEffect } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

export const TITLE_LEVELS = [ 2, 3, 4, 5, 6 ];
export const DEFAULT_TITLE_LEVEL = 3;

/**
 * @param {unknown} level Gespeicherte Ebene.
 * @return {number} Ebene 2–6 (Standard 3).
 */
export function safeTitleLevel( level ) {
	return TITLE_LEVELS.includes( level ) ? level : DEFAULT_TITLE_LEVEL;
}

/**
 * Übernimmt die Ebene des Elternblocks in das Attribut `level`.
 *
 * @param {unknown}                 contextLevel  Ebene aus dem Kontext.
 * @param {unknown}                 level         Eigenes Attribut.
 * @param {(attrs: Object) => void} setAttributes Setter des Blocks.
 */
export function useContextLevel( contextLevel, level, setAttributes ) {
	const { __unstableMarkNextChangeAsNotPersistent: markNotPersistent } =
		useDispatch( blockEditorStore );
	const wanted = TITLE_LEVELS.includes( contextLevel ) ? contextLevel : null;

	useEffect( () => {
		if ( wanted !== null && wanted !== level ) {
			markNotPersistent?.();
			setAttributes( { level: wanted } );
		}
	}, [ wanted, level, markNotPersistent, setAttributes ] );
}

/**
 * Auswahl der Ebene (für den Elternblock).
 *
 * @param {Object}                  props
 * @param {unknown}                 props.value    Ebene.
 * @param {(level: number) => void} props.onChange Setter.
 * @return {Element} Auswahl.
 */
export function TitleLevelControl( { value, onChange } ) {
	return (
		<SelectControl
			__nextHasNoMarginBottom
			__next40pxDefaultSize
			label={ __( 'Überschrift-Ebene der Titel', 'cf65-blocks' ) }
			value={ String( safeTitleLevel( value ) ) }
			options={ TITLE_LEVELS.map( ( level ) => ( {
				label: `H${ level }`,
				value: String( level ),
			} ) ) }
			onChange={ ( next ) => onChange( Number( next ) ) }
		/>
	);
}
