/**
 * Gemeinsame Auswahllisten für Container-Blöcke ('' = Standard).
 */
import { __ } from '@wordpress/i18n';

import {
	horizontalIcons,
	textAlignIcons,
	verticalIcons,
	spreadIcons,
} from './control-icons';

export const TEXT_ALIGN_OPTIONS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{
		label: __( 'Links', 'cf65-blocks' ),
		value: 'left',
		icon: textAlignIcons.left,
	},
	{
		label: __( 'Mitte', 'cf65-blocks' ),
		value: 'center',
		icon: textAlignIcons.center,
	},
	{
		label: __( 'Rechts', 'cf65-blocks' ),
		value: 'right',
		icon: textAlignIcons.right,
	},
];

/** Hauptachse (justify-content), z. B. vertikal in Spalten-Flexboxen. */
export const VERTICAL_OPTIONS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{
		label: __( 'Oben', 'cf65-blocks' ),
		value: 'flex-start',
		icon: verticalIcons.start,
	},
	{
		label: __( 'Mitte', 'cf65-blocks' ),
		value: 'center',
		icon: verticalIcons.center,
	},
	{
		label: __( 'Unten', 'cf65-blocks' ),
		value: 'flex-end',
		icon: verticalIcons.end,
	},
];

/**
 * @param {'vertical'|'horizontal'} axis Hauptachse.
 * @return {Array<Object>} Verteilungen des freien Raums.
 */
export const spreadOptions = ( axis ) => [
	{
		label: __( 'Aussen anliegend', 'cf65-blocks' ),
		value: 'space-between',
		icon: spreadIcons[ 'space-between' ][ axis ],
	},
	{
		label: __( 'Mit halbem Rand', 'cf65-blocks' ),
		value: 'space-around',
		icon: spreadIcons[ 'space-around' ][ axis ],
	},
	{
		label: __( 'Gleichmässig', 'cf65-blocks' ),
		value: 'space-evenly',
		icon: spreadIcons[ 'space-evenly' ][ axis ],
	},
];

/** Querachse (align-items), z. B. horizontal in Spalten-Flexboxen. */
export const HORIZONTAL_OPTIONS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{
		label: __( 'Links', 'cf65-blocks' ),
		value: 'flex-start',
		icon: horizontalIcons.start,
	},
	{
		label: __( 'Mitte', 'cf65-blocks' ),
		value: 'center',
		icon: horizontalIcons.center,
	},
	{
		label: __( 'Rechts', 'cf65-blocks' ),
		value: 'flex-end',
		icon: horizontalIcons.end,
	},
];
