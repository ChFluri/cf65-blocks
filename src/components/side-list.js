/**
 * Beschreibt vier Seiten für `SidesControl`.
 */
import { __ } from '@wordpress/i18n';

import { sideIcons } from './control-icons';

const SIDES = [
	[ 'Top', __( 'oben', 'cf65-blocks' ), sideIcons.top ],
	[ 'Right', __( 'rechts', 'cf65-blocks' ), sideIcons.right ],
	[ 'Bottom', __( 'unten', 'cf65-blocks' ), sideIcons.bottom ],
	[ 'Left', __( 'links', 'cf65-blocks' ), sideIcons.left ],
];

/**
 * @param {string}                        prefix   Anfang der Attributnamen.
 * @param {string|Object<string, string>} [shared] Gemeinsames Attribut, für alle oder pro Seite.
 * @return {import('./cascade').Side[]} Seiten.
 */
export const sideList = ( prefix, shared ) =>
	SIDES.map( ( [ name, label, icon ] ) => ( {
		attribute: prefix + name,
		label,
		icon,
		shared: typeof shared === 'string' ? shared : shared?.[ name ],
	} ) );
