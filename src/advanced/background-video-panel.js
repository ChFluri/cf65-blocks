/**
 * Panel „Hintergrundvideo“ (Tab „Style“) und Vorschau im Editor.
 */
import { MediaUpload, MediaUploadCheck } from '@wordpress/block-editor';
import {
	Button,
	Flex,
	PanelBody,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import { ATTRIBUTE, sanitizeBackgroundVideo } from './background-video';

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element} Panel.
 */
export function BackgroundVideoPanel( { attributes, setAttributes } ) {
	const value = attributes[ ATTRIBUTE ];
	const url = typeof value?.url === 'string' ? value.url : '';
	const invalid = url !== '' && ! sanitizeBackgroundVideo( value );
	const set = ( next ) =>
		setAttributes( {
			[ ATTRIBUTE ]: next.url
				? {
						url: next.url,
						...( next.id && { id: next.id } ),
						...( next.hideMobile && { hideMobile: true } ),
					}
				: undefined,
		} );
	return (
		<PanelBody
			title={ __( 'Hintergrundvideo', 'cf65-blocks' ) }
			initialOpen={ false }
		>
			<MediaUploadCheck>
				<Flex justify="flex-start" gap={ 2 }>
					<MediaUpload
						allowedTypes={ [ 'video' ] }
						value={ value?.id }
						onSelect={ ( media ) =>
							set( { ...value, url: media?.url, id: media?.id } )
						}
						render={ ( { open } ) => (
							<Button
								variant="secondary"
								size="small"
								onClick={ open }
							>
								{ url
									? __( 'Video ersetzen', 'cf65-blocks' )
									: __( 'Video wählen', 'cf65-blocks' ) }
							</Button>
						) }
					/>
					{ url && (
						<Button
							variant="tertiary"
							size="small"
							isDestructive
							onClick={ () => set( {} ) }
						>
							{ __( 'Entfernen', 'cf65-blocks' ) }
						</Button>
					) }
				</Flex>
			</MediaUploadCheck>
			<div style={ { marginTop: 16 } }>
				<TextControl
					__nextHasNoMarginBottom
					__next40pxDefaultSize
					type="url"
					label={ __( 'Adresse der Videodatei', 'cf65-blocks' ) }
					help={
						invalid
							? __(
									'Keine Videodatei (MP4, WebM). YouTube und Vimeo gehen hier nicht.',
									'cf65-blocks'
								)
							: __(
									'Läuft ohne Ton und endlos. Besucher können es anhalten; bei reduzierter Bewegung startet es nicht von selbst. Bis es lädt, sieht man das Hintergrundbild.',
									'cf65-blocks'
								)
					}
					value={ url }
					onChange={ ( next ) =>
						set( {
							url: next.trim(),
							hideMobile: value?.hideMobile,
						} )
					}
				/>
			</div>
			{ url && (
				<ToggleControl
					__nextHasNoMarginBottom
					label={ __(
						'Auf dem Handy nur das Hintergrundbild',
						'cf65-blocks'
					) }
					checked={ value.hideMobile === true }
					onChange={ ( hideMobile ) =>
						set( { ...value, hideMobile } )
					}
				/>
			) }
		</PanelBody>
	);
}

/**
 * Standbild im Editor, damit beim Schreiben nichts bewegt.
 *
 * @param {Object} props
 * @param {Object} props.value Geprüftes Video.
 * @return {Element} Video.
 */
export function BackgroundVideoPreview( { value } ) {
	return (
		<video
			className={ `cf65-bg-video cf65-bg-video__media${
				value.hideMobile ? ' is-hidden-mobile' : ''
			}` }
			src={ value.url }
			muted
			playsInline
			preload="metadata"
			tabIndex={ -1 }
			aria-hidden="true"
		/>
	);
}
