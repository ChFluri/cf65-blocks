/**
 * Gemeinsame Style-Panels (UMSETZPLAN Kap. 4.2) – Spiegel von
 * includes/Styles/Panels.php. Quelle: includes/Styles/panels.json.
 *
 * Im Editor kommen Attribute und Supports ohnehin vom Server (dort per
 * `block_type_metadata` ergänzt). `withPanels()` liefert dieselben Daten
 * ohne Server, z. B. für die Style-Map in `edit.js` und für Tests.
 */
import panels from '../../../includes/Styles/panels.json';

/** Panel-Name → Definition (ohne `$comment`). */
export const PANELS = Object.fromEntries(
	Object.entries( panels ).filter( ( [ name ] ) => ! name.startsWith( '$' ) )
);

/**
 * Panels mit `auto: true`: jeder cf65-Block mit `uniqueId` erhält sie.
 */
export const AUTO_PANELS = Object.keys( PANELS ).filter(
	( name ) => PANELS[ name ].auto === true
);

/**
 * Gewählte Panels inkl. automatischer (Reihenfolge wie Panels::apply()).
 *
 * @param {Object} metadata block.json bzw. Blocktyp.
 * @return {string[]} Panelnamen (auch unbekannte).
 */
function panelNames( metadata ) {
	const list = metadata?.supports?.cf65?.panels;
	const names = Array.isArray( list ) ? [ ...list ] : [];
	if (
		typeof metadata?.name === 'string' &&
		metadata.name.startsWith( 'cf65/' ) &&
		metadata.attributes &&
		'uniqueId' in metadata.attributes
	) {
		for ( const name of AUTO_PANELS ) {
			if ( ! names.includes( name ) ) {
				names.push( name );
			}
		}
	}
	return names;
}

/**
 * @param {Object} metadata block.json bzw. Blocktyp.
 * @return {string[]} Gewählte, bekannte Panels.
 */
export function blockPanels( metadata ) {
	return panelNames( metadata ).filter( ( name ) => PANELS[ name ] );
}

/**
 * Ergänzt Metadaten um Attribute, Styles und Bindungen der gewählten Panels.
 *
 * @param {Object} metadata block.json.
 * @return {Object} Neue Metadaten (unverändert ohne Panels).
 */
export function withPanels( metadata ) {
	const all = panelNames( metadata );
	const names = all.filter( ( name ) => PANELS[ name ] );
	if ( ! names.length ) {
		return metadata;
	}
	const cf65 = metadata.supports?.cf65 ?? {};
	const attributes = { ...( metadata.attributes ?? {} ) };
	const styles = [ ...( cf65.styles ?? [] ) ];
	const dynamic = { ...( cf65.dynamic ?? {} ) };
	const capabilities = { ...( cf65.capabilities ?? {} ) };

	for ( const name of names ) {
		const definition = PANELS[ name ];
		for ( const [ attr, schema ] of Object.entries(
			definition.attributes ?? {}
		) ) {
			if ( ! ( attr in attributes ) ) {
				attributes[ attr ] = schema;
			}
		}
		styles.push( ...( definition.styles ?? [] ) );
		Object.assign( capabilities, definition.capabilities );
		for ( const [ attr, spec ] of Object.entries(
			definition.dynamic ?? {}
		) ) {
			if ( ! ( attr in dynamic ) ) {
				dynamic[ attr ] = spec;
			}
		}
	}

	return {
		...metadata,
		attributes,
		supports: {
			...metadata.supports,
			cf65: {
				...cf65,
				panels: all,
				styles,
				...( Object.keys( dynamic ).length ? { dynamic } : {} ),
				...( Object.keys( capabilities ).length
					? { capabilities }
					: {} ),
			},
		},
	};
}

/**
 * Welche Tabs Panels eines Blocks füllen.
 *
 * @param {Object} metadata Blocktyp.
 * @return {{layout: boolean, style: boolean}} Tabs („Erweitert“ ist immer da).
 */
export function panelTabs( metadata ) {
	const tabs = { layout: false, style: false };
	for ( const name of blockPanels( metadata ) ) {
		const { tab } = PANELS[ name ];
		if ( tab === 'layout' || tab === 'style' ) {
			tabs[ tab ] = true;
		}
	}
	return tabs;
}
