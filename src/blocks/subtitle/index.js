import { createBlock, registerBlockType } from '@wordpress/blocks';

import { textAttributes } from '../../components/text-attributes';
import Edit from './edit';
import metadata from './block.json';
import deprecated from './deprecated';
import save from './save';
import './style.scss';

registerBlockType( metadata.name, {
	edit: Edit,
	save,
	deprecated,
	transforms: {
		from: [
			{
				type: 'block',
				blocks: [ 'cf65/text', 'cf65/heading' ],
				transform: ( attributes ) =>
					createBlock(
						'cf65/subtitle',
						textAttributes( attributes )
					),
			},
		],
		to: [
			{
				type: 'block',
				blocks: [ 'cf65/text' ],
				transform: ( attributes ) =>
					createBlock( 'cf65/text', textAttributes( attributes ) ),
			},
			{
				type: 'block',
				blocks: [ 'cf65/heading' ],
				transform: ( attributes ) =>
					createBlock( 'cf65/heading', textAttributes( attributes ) ),
			},
		],
	},
} );
