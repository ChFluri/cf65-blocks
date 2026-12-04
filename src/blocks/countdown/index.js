/**
 * Dynamischer Block: speichert kein HTML, gerendert wird auf dem Server
 * (CountdownRenderer). Deshalb weder Fixture noch `deprecated`.
 */
import { registerBlockType } from '@wordpress/blocks';

import Edit from './edit';
import metadata from './block.json';
import './style.scss';

registerBlockType( metadata.name, {
	edit: Edit,
	save: () => null,
} );
