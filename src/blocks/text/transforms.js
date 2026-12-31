/**
 * Umwandlungen Absatz ↔ cf65/text ↔ cf65/heading.
 *
 * Die uniqueId wird bewusst nicht übernommen: der neue Block vergibt im
 * Editor selbst eine (useUniqueId).
 */
import { createBlock } from '@wordpress/blocks';

import { textAttributes } from '../../components/text-attributes';

const transforms = {
	from: [
		{
			type: 'block',
			blocks: [ 'core/paragraph' ],
			transform: ( { content, anchor, className } ) =>
				createBlock( 'cf65/text', {
					content: String( content ?? '' ),
					anchor,
					className,
				} ),
		},
		{
			type: 'block',
			blocks: [ 'cf65/heading' ],
			transform: ( attributes ) =>
				createBlock( 'cf65/text', textAttributes( attributes ) ),
		},
	],
	to: [
		{
			type: 'block',
			blocks: [ 'core/paragraph' ],
			transform: ( { content, anchor, className } ) =>
				createBlock( 'core/paragraph', { content, anchor, className } ),
		},
		{
			type: 'block',
			blocks: [ 'cf65/heading' ],
			transform: ( attributes ) =>
				createBlock( 'cf65/heading', textAttributes( attributes ) ),
		},
	],
};

export default transforms;
