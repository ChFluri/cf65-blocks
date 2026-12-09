/**
 * Editor-Erweiterung Conditional Display (UMSETZPLAN Kap. 4.6).
 *
 * - Attribut `cf65Conditions` für cf65-Blöcke und – sofern auf dem Server
 *   nicht abgeschaltet – für alle übrigen Blöcke. Der Server registriert es
 *   ebenfalls (ConditionalDisplay::add_attribute()); der Filter hier deckt
 *   Blöcke ab, die nur im Editor registriert werden.
 * - Panel „Bedingte Anzeige“: bei cf65-Blöcken im Tab „Erweitert“, sonst in
 *   den Block-Einstellungen.
 * - Blöcke mit Bedingungen erhalten im Editor einen gestrichelten Rahmen.
 */
import { InspectorControls } from '@wordpress/block-editor';
import { getBlockType } from '@wordpress/blocks';
import { createHigherOrderComponent } from '@wordpress/compose';
import { addFilter } from '@wordpress/hooks';

import { AdvancedPanels } from '../components/inspector-tabs';
import { isPanelHidden } from '../editor/roles';
import ConditionsPanel, { conditionsConfig } from './panel';
import { ATTRIBUTE, hasConditions } from './rules';

const PREFIX = 'cf65/';

/**
 * Ob ein Blocktyp Bedingungen unterstützt.
 *
 * @param {string} name Blockname.
 * @return {boolean} Unterstützt.
 */
export function supportsConditions( name ) {
	if ( typeof name !== 'string' ) {
		return false;
	}
	return name.startsWith( PREFIX ) || conditionsConfig().coreBlocks !== false;
}

/**
 * `blocks.registerBlockType`: Attribut ergänzen.
 *
 * @param {Object} settings Blocktyp.
 * @param {string} name     Blockname.
 * @return {Object} Blocktyp.
 */
export function addAttribute( settings, name ) {
	if ( ! supportsConditions( name ) || settings.attributes?.[ ATTRIBUTE ] ) {
		return settings;
	}
	return {
		...settings,
		attributes: {
			...settings.attributes,
			[ ATTRIBUTE ]: { type: 'object' },
		},
	};
}

const withConditionsPanel = createHigherOrderComponent(
	( BlockEdit ) => ( props ) => {
		const { name, isSelected } = props;
		if (
			! isSelected ||
			isPanelHidden( 'conditions' ) ||
			! supportsConditions( name ) ||
			! getBlockType( name )?.attributes?.[ ATTRIBUTE ]
		) {
			return <BlockEdit { ...props } />;
		}
		const panel = (
			<ConditionsPanel
				attributes={ props.attributes }
				setAttributes={ props.setAttributes }
				context={ props.context }
			/>
		);
		return (
			<>
				<BlockEdit { ...props } />
				{ name.startsWith( PREFIX ) ? (
					<AdvancedPanels.Fill>{ panel }</AdvancedPanels.Fill>
				) : (
					<InspectorControls>{ panel }</InspectorControls>
				) }
			</>
		);
	},
	'withCf65ConditionsPanel'
);

const withConditionsMarker = createHigherOrderComponent(
	( BlockListBlock ) => ( props ) => {
		if ( ! hasConditions( props.attributes ) ) {
			return <BlockListBlock { ...props } />;
		}
		const className = [ props.className, 'cf65-has-conditions' ]
			.filter( Boolean )
			.join( ' ' );
		return <BlockListBlock { ...props } className={ className } />;
	},
	'withCf65ConditionsMarker'
);

/**
 * Registriert die Filter (einmal, im Editor-Skript).
 */
export function registerConditions() {
	addFilter(
		'blocks.registerBlockType',
		'cf65-blocks/conditions/attribute',
		addAttribute
	);
	addFilter(
		'editor.BlockEdit',
		'cf65-blocks/conditions/panel',
		withConditionsPanel
	);
	addFilter(
		'editor.BlockListBlock',
		'cf65-blocks/conditions/marker',
		withConditionsMarker
	);
}
