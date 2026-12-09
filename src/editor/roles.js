/**
 * Role Manager (UMSETZPLAN E20): für die angemeldete Person ausgeblendete
 * Panels. Die Liste kommt aus PHP (`cf65BlocksConfig.hiddenPanels`,
 * RoleManager::hidden_for_current_user()). Nur Oberfläche: gespeicherte
 * Werte wirken weiter, gesperrte Blöcke nimmt der Server aus dem Inserter.
 */

/** Ausblendbare Panels, wie RoleManager::PANELS. */
export const ROLE_PANELS = [
	'dynamic',
	'conditions',
	'motion',
	'transform',
	'shapes',
	'customCss',
	'blockStyles',
];

/**
 * @param {string} key Panel aus ROLE_PANELS.
 * @return {boolean} Für die angemeldete Person ausgeblendet.
 */
export function isPanelHidden( key ) {
	const hidden = globalThis.window?.cf65BlocksConfig?.hiddenPanels;
	return Array.isArray( hidden ) && hidden.includes( key );
}
