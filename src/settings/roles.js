/**
 * Sperrlisten des Role Managers (RoleManager.php): pro Rolle
 * `{ blocks: string[], panels: string[] }`, gespeichert wird nur Gesperrtes.
 */

/**
 * @param {Object} config Sperrlisten.
 * @param {string} role   Rolle.
 * @param {string} kind   `blocks` oder `panels`.
 * @param {string} item   Blockname oder Panel.
 * @return {boolean} Erlaubt (nicht gesperrt).
 */
export function isAllowed( config, role, kind, item ) {
	return ! ( config?.[ role ]?.[ kind ] ?? [] ).includes( item );
}

/**
 * Erlaubt oder sperrt Einträge einer Rolle. Rollen ohne Sperren entfallen.
 *
 * @param {Object}   config  Sperrlisten.
 * @param {string}   role    Rolle.
 * @param {string}   kind    `blocks` oder `panels`.
 * @param {string[]} items   Blocknamen oder Panels.
 * @param {boolean}  allowed Erlauben (true) oder sperren.
 * @return {Object} Neue Sperrlisten.
 */
export function setAllowed( config, role, kind, items, allowed ) {
	const entry = {
		blocks: [],
		panels: [],
		...( config?.[ role ] ?? {} ),
	};
	const hidden = new Set( entry[ kind ] );
	items.forEach( ( item ) =>
		allowed ? hidden.delete( item ) : hidden.add( item )
	);
	const next = { ...entry, [ kind ]: [ ...hidden ].sort() };
	const rest = { ...config };
	delete rest[ role ];
	return next.blocks.length || next.panels.length
		? { ...rest, [ role ]: next }
		: rest;
}
