/**
 * Editor: Vorschau tickt live (Zeitzone der Website wie auf dem Server).
 * Nach Ablauf zeigt sie, was die Website zeigt; „ausblenden“ wird im
 * Editor nur als Hinweis dargestellt.
 */
import { InspectorControls, useBlockProps } from '@wordpress/block-editor';
import {
	DateTimePicker,
	Notice,
	PanelBody,
	SelectControl,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
// Skript von WordPress (extern, wp.date; nicht im package.json).
// eslint-disable-next-line import/no-extraneous-dependencies
import { getDate } from '@wordpress/date';
import { useEffect, useState } from '@wordpress/element';
import { __, _n } from '@wordpress/i18n';

import ColorPanel from '../../components/color-panel';
import InspectorTabs from '../../components/inspector-tabs';
import LengthControl from '../../components/length-control';
import ResponsiveLength from '../../components/responsive-length';
import { PartTypographyPanel } from '../../components/text-style-panels';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import useBlockCss from '../../styles/use-block-css';
import metadata from './block.json';
import { activeUnits, pad, remainingSeconds, split } from './time';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;

const UNIT_TOGGLES = [
	[ 'showDays', __( 'Tage', 'cf65-blocks' ) ],
	[ 'showHours', __( 'Stunden', 'cf65-blocks' ) ],
	[ 'showMinutes', __( 'Minuten', 'cf65-blocks' ) ],
	[ 'showSeconds', __( 'Sekunden', 'cf65-blocks' ) ],
];

const EXPIRY_OPTIONS = [
	{ label: __( 'Bei 0 stehen bleiben', 'cf65-blocks' ), value: 'zero' },
	{ label: __( 'Text anzeigen', 'cf65-blocks' ), value: 'text' },
	{ label: __( 'Block ausblenden', 'cf65-blocks' ), value: 'hide' },
];

const ALIGN_OPTIONS = [
	{ label: __( 'Standard', 'cf65-blocks' ), value: '' },
	{ label: __( 'Links', 'cf65-blocks' ), value: 'start' },
	{ label: __( 'Mitte', 'cf65-blocks' ), value: 'center' },
	{ label: __( 'Rechts', 'cf65-blocks' ), value: 'end' },
];

/**
 * @param {string} unit  Einheit.
 * @param {number} value Wert.
 * @return {string} Bezeichnung.
 */
function unitLabel( unit, value ) {
	switch ( unit ) {
		case 'days':
			return _n( 'Tag', 'Tage', value, 'cf65-blocks' );
		case 'hours':
			return _n( 'Stunde', 'Stunden', value, 'cf65-blocks' );
		case 'minutes':
			return _n( 'Minute', 'Minuten', value, 'cf65-blocks' );
		default:
			return _n( 'Sekunde', 'Sekunden', value, 'cf65-blocks' );
	}
}

/**
 * Restzeit in Sekunden, aktualisiert jede Sekunde.
 *
 * @param {number|null} target Zielzeitpunkt (ms) oder null.
 * @return {number} Restzeit.
 */
function useRemaining( target ) {
	const [ now, setNow ] = useState( () => Date.now() );
	useEffect( () => {
		if ( target === null ) {
			return undefined;
		}
		const interval = window.setInterval( () => setNow( Date.now() ), 1000 );
		return () => window.clearInterval( interval );
	}, [ target ] );
	return target === null ? 0 : remainingSeconds( target, now );
}

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { uniqueId, date, expiry, showLabels } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const target = date ? getDate( date ).getTime() : null;
	const remaining = useRemaining( Number.isFinite( target ) ? target : null );
	const expired = target !== null && remaining === 0;
	const units = activeUnits( attributes );
	const parts = split( remaining, units );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const blockProps = useBlockProps( {
		className: `${ blockClassName( 'countdown', uniqueId ) }${
			expired ? ' is-expired' : ''
		}`,
	} );
	const props = { attributes, setAttributes };

	return (
		<>
			<InspectorControls>
				<InspectorTabs
					layout={
						<>
							<PanelBody
								title={ __( 'Zieldatum', 'cf65-blocks' ) }
							>
								<DateTimePicker
									currentDate={ date || null }
									is12Hour={ false }
									onChange={ ( next ) =>
										setAttributes( {
											date: next || undefined,
										} )
									}
								/>
								<p className="components-base-control__help">
									{ __(
										'Zeitzone der Website (Einstellungen › Allgemein).',
										'cf65-blocks'
									) }
								</p>
							</PanelBody>
							<PanelBody title={ __( 'Anzeige', 'cf65-blocks' ) }>
								{ UNIT_TOGGLES.map(
									( [ attribute, label ] ) => (
										<ToggleControl
											__nextHasNoMarginBottom
											key={ attribute }
											label={ label }
											checked={
												attributes[ attribute ] !==
												false
											}
											onChange={ ( next ) =>
												setAttributes( {
													[ attribute ]: next,
												} )
											}
										/>
									)
								) }
								<ToggleControl
									__nextHasNoMarginBottom
									label={ __(
										'Bezeichnungen anzeigen',
										'cf65-blocks'
									) }
									checked={ showLabels !== false }
									onChange={ ( next ) =>
										setAttributes( { showLabels: next } )
									}
								/>
								<SelectControl
									__nextHasNoMarginBottom
									__next40pxDefaultSize
									label={ __( 'Nach Ablauf', 'cf65-blocks' ) }
									value={ expiry }
									options={ EXPIRY_OPTIONS }
									onChange={ ( next ) =>
										setAttributes( { expiry: next } )
									}
								/>
								{ expiry === 'text' && (
									<TextControl
										__nextHasNoMarginBottom
										__next40pxDefaultSize
										label={ __(
											'Text nach Ablauf',
											'cf65-blocks'
										) }
										placeholder={ __(
											'Abgelaufen.',
											'cf65-blocks'
										) }
										value={ attributes.expiredText ?? '' }
										onChange={ ( next ) =>
											setAttributes( {
												expiredText: next,
											} )
										}
									/>
								) }
								<SelectControl
									__nextHasNoMarginBottom
									__next40pxDefaultSize
									label={ __( 'Ausrichtung', 'cf65-blocks' ) }
									value={ attributes.align ?? '' }
									options={ ALIGN_OPTIONS }
									onChange={ ( next ) =>
										setAttributes( {
											align: next || undefined,
										} )
									}
								/>
								<ResponsiveLength
									{ ...props }
									attribute="gap"
									label={ __(
										'Abstand zwischen Feldern',
										'cf65-blocks'
									) }
								/>
							</PanelBody>
						</>
					}
					style={
						<>
							<PanelBody title={ __( 'Felder', 'cf65-blocks' ) }>
								<ResponsiveLength
									{ ...props }
									attribute="boxPadding"
									label={ __(
										'Innenabstand',
										'cf65-blocks'
									) }
								/>
								<LengthControl
									label={ __( 'Eckenradius', 'cf65-blocks' ) }
									value={ attributes.boxRadius }
									onChange={ ( next ) =>
										setAttributes( { boxRadius: next } )
									}
								/>
								<LengthControl
									label={ __(
										'Rahmenbreite',
										'cf65-blocks'
									) }
									value={ attributes.boxBorderWidth }
									onChange={ ( next ) =>
										setAttributes( {
											boxBorderWidth: next,
										} )
									}
									maxPx={ 20 }
								/>
							</PanelBody>
							<PartTypographyPanel
								{ ...props }
								title={ __( 'Zahl', 'cf65-blocks' ) }
								part="number"
								lineHeight={ 1.1 }
							/>
							<PartTypographyPanel
								{ ...props }
								title={ __( 'Bezeichnung', 'cf65-blocks' ) }
								part="label"
							/>
							<ColorPanel
								title={ __( 'Farben', 'cf65-blocks' ) }
								colorSettings={ [
									{
										label: __(
											'Hintergrund der Felder',
											'cf65-blocks'
										),
										value: attributes.boxBackground,
										onChange: ( next ) =>
											setAttributes( {
												boxBackground: next,
											} ),
									},
									{
										label: __(
											'Rahmen der Felder',
											'cf65-blocks'
										),
										value: attributes.boxBorderColor,
										onChange: ( next ) =>
											setAttributes( {
												boxBorderColor: next,
											} ),
									},
									{
										label: __( 'Zahl', 'cf65-blocks' ),
										value: attributes.numberColor,
										onChange: ( next ) =>
											setAttributes( {
												numberColor: next,
											} ),
									},
									{
										label: __(
											'Bezeichnung',
											'cf65-blocks'
										),
										value: attributes.labelColor,
										onChange: ( next ) =>
											setAttributes( {
												labelColor: next,
											} ),
									},
									{
										label: __( 'Text', 'cf65-blocks' ),
										value: attributes.textColor,
										onChange: ( next ) =>
											setAttributes( {
												textColor: next,
											} ),
									},
								] }
							/>
						</>
					}
				/>
			</InspectorControls>

			{ css && <style>{ css }</style> }
			<div { ...blockProps }>
				{ target === null && (
					<Notice status="info" isDismissible={ false }>
						{ __(
							'Zieldatum in den Einstellungen wählen. Ohne Datum zeigt die Website nichts an.',
							'cf65-blocks'
						) }
					</Notice>
				) }
				{ expired && expiry === 'hide' && (
					<Notice status="warning" isDismissible={ false }>
						{ __(
							'Abgelaufen: Der Block ist auf der Website ausgeblendet.',
							'cf65-blocks'
						) }
					</Notice>
				) }
				{ expired && expiry === 'text' ? (
					<p className="cf65-countdown__expired">
						{ attributes.expiredText ||
							__( 'Abgelaufen.', 'cf65-blocks' ) }
					</p>
				) : (
					<div className="cf65-countdown__units">
						{ Object.entries( parts ).map( ( [ unit, value ] ) => (
							<div className="cf65-countdown__unit" key={ unit }>
								<span className="cf65-countdown__number">
									{ pad( unit, value ) }
								</span>
								{ showLabels !== false && (
									<span className="cf65-countdown__label">
										{ unitLabel( unit, value ) }
									</span>
								) }
							</div>
						) ) }
					</div>
				) }
			</div>
		</>
	);
}
