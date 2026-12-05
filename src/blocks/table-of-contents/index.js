/**
 * Dynamischer Block: speichert kein HTML, gerendert wird auf dem Server
 * (TocRenderer). Deshalb weder Fixture noch `deprecated`.
 */
import { registerBlockType } from '@wordpress/blocks';

import Edit from './edit';
import metadata from './block.json';
import './style.scss';

registerBlockType( metadata.name, {
	edit: Edit,
	save: () => null,
} );
