/**
 * Dynamischer Block: gerendert wird auf dem Server (PostsRenderer).
 * Gespeichert werden nur die Innenblöcke (Item-Template). Deshalb weder
 * Fixture noch `deprecated`.
 */
import { InnerBlocks } from '@wordpress/block-editor';
import { registerBlockType } from '@wordpress/blocks';

import Edit from './edit';
import metadata from './block.json';
import './style.scss';

registerBlockType( metadata.name, {
	edit: Edit,
	save: () => <InnerBlocks.Content />,
} );
