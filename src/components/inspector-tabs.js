/**
 * Inspector mit drei Tabs: Layout · Style · Advanced (UMSETZPLAN Kap. 4.1).
 *
 * Gemeinsame Style-Panels (src/extensions/panels) erscheinen über Slots am
 * Ende der Tabs „Layout“ bzw. „Style“; die Tabs werden dann auch ohne
 * eigenen Inhalt des Blocks angezeigt. Der Tab „Erweitert“ ist immer da:
 * Jeder cf65-Block hat dort mindestens „Bedingte Anzeige“ (src/conditions).
 */
import { useBlockEditContext } from '@wordpress/block-editor';
import { getBlockType } from '@wordpress/blocks';
import { createSlotFill, TabPanel } from '@wordpress/components';
import { useLayoutEffect, useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

import { panelTabs } from '../extensions/panels/definitions';
import { advancedIcon, layoutIcon, styleIcon } from './control-icons';

/**
 * @param {Element} icon  Icon.
 * @param {string}  label Beschriftung.
 * @return {Element} Titel mit Icon darüber.
 */
const tabTitle = ( icon, label ) => (
	<span className="cf65-inspector-tabs__title">
		{ icon }
		{ label }
	</span>
);

const TABS = [
	{
		name: 'layout',
		title: tabTitle( layoutIcon, __( 'Layout', 'cf65-blocks' ) ),
	},
	{
		name: 'style',
		title: tabTitle( styleIcon, __( 'Style', 'cf65-blocks' ) ),
	},
	{
		name: 'advanced',
		title: tabTitle( advancedIcon, __( 'Erweitert', 'cf65-blocks' ) ),
	},
];

export const LayoutPanels = createSlotFill( 'Cf65InspectorLayoutPanels' );
export const StyleTopPanels = createSlotFill( 'Cf65InspectorStyleTopPanels' );
export const StylePanels = createSlotFill( 'Cf65InspectorStylePanels' );
export const AdvancedPanels = createSlotFill( 'Cf65InspectorAdvancedPanels' );

const TOGGLE = '.components-panel__body-toggle';

/**
 * Schliesst alle offenen Panels eines Tabs bis auf eines. `PanelBody`
 * verwaltet seinen Zustand selbst, deshalb über die Knöpfe.
 *
 * @param {Element} container Inhalt des Tabs.
 * @param {Element} keep      Knopf des Panels, das offen bleibt.
 */
function closeOthers( container, keep ) {
	container
		.querySelectorAll( `${ TOGGLE }[aria-expanded="true"]` )
		.forEach( ( toggle ) => toggle !== keep && toggle.click() );
}

/**
 * Inhalt eines Tabs; es ist immer höchstens ein Panel offen.
 *
 * @param {Object}  props
 * @param {Element} props.children Panels.
 * @return {Element} Inhalt.
 */
function TabContent( { children } ) {
	const ref = useRef();
	useLayoutEffect( () => {
		closeOthers(
			ref.current,
			ref.current.querySelector( `${ TOGGLE }[aria-expanded="true"]` )
		);
	}, [] );
	return (
		// Nur Beobachter: Bedient werden die Knöpfe der Panels selbst.

		<div
			ref={ ref }
			className="cf65-inspector-tabs__panel"
			onClickCapture={ ( { target } ) => {
				const toggle = target.closest?.( TOGGLE );
				if ( toggle?.getAttribute( 'aria-expanded' ) === 'false' ) {
					closeOthers( ref.current, toggle );
				}
			} }
		>
			{ children }
		</div>
	);
}

/**
 * @param {Object}  props
 * @param {Element} [props.layout]   Inhalt Tab „Layout“.
 * @param {Element} [props.style]    Inhalt Tab „Style“.
 * @param {Element} [props.advanced] Inhalt Tab „Erweitert“.
 * @return {Element} Tabs.
 */
export default function InspectorTabs( { layout, style, advanced } ) {
	const { name } = useBlockEditContext();
	const withPanels = panelTabs( name ? getBlockType( name ) : undefined );

	const content = {
		layout: ( layout || withPanels.layout ) && (
			<>
				{ layout }
				<LayoutPanels.Slot />
			</>
		),
		style: ( style || withPanels.style ) && (
			<>
				<StyleTopPanels.Slot />
				{ style }
				<StylePanels.Slot />
			</>
		),
		advanced: (
			<>
				{ advanced }
				<AdvancedPanels.Slot />
			</>
		),
	};
	const tabs = TABS.filter( ( tab ) => content[ tab.name ] );

	return (
		<TabPanel className="cf65-inspector-tabs" tabs={ tabs }>
			{ ( tab ) => (
				<TabContent key={ tab.name }>
					{ content[ tab.name ] }
				</TabContent>
			) }
		</TabPanel>
	);
}
