/**
 * Editor: Vorschau (Bild oder dunkle Fläche mit Play-Button). Das Video
 * selbst wird im Editor nie eingebettet – keine Verbindung zu YouTube oder
 * Vimeo beim Bearbeiten.
 */
import {
	BlockControls,
	InspectorControls,
	MediaPlaceholder,
	MediaReplaceFlow,
	MediaUpload,
	MediaUploadCheck,
	useBlockProps,
} from '@wordpress/block-editor';
import {
	Button,
	Notice,
	PanelBody,
	SelectControl,
	TextControl,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import ColorPanel from '../../components/color-panel';
import InspectorTabs from '../../components/inspector-tabs';
import LengthControl from '../../components/length-control';
import { withPanels } from '../../extensions/panels/definitions';
import { blockClassName, useUniqueId } from '../../extensions/unique-id';
import { IMAGE_SCHEMES, sanitizeUrl } from '../../security/sanitize';
import useBlockCss from '../../styles/use-block-css';
import { positiveInt } from '../image/save';
import metadata from './block.json';
import { parseVideoUrl } from './provider';
import { LINK_CLASS, PLAY_CLASS, PlayIcon, linkLabel } from './save';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;

const RATIO_OPTIONS = [
	{ label: '16:9', value: '' },
	{ label: '21:9', value: '21/9' },
	{ label: '4:3', value: '4/3' },
	{ label: '1:1', value: '1/1' },
	{ label: __( '9:16 (hochkant)', 'cf65-blocks' ), value: '9/16' },
];

/**
 * Hinweis, wie das Video abgespielt wird.
 *
 * @param {Object} attributes Attribute.
 * @return {{status: string, text: string}} Hinweis für `<Notice>`.
 */
function sourceNotice( attributes ) {
	const video = parseVideoUrl( attributes.videoUrl );
	if ( video?.provider === 'youtube' ) {
		return {
			status: 'success',
			text: __(
				'YouTube erkannt. Der Player lädt erst beim Klick, über youtube-nocookie.com.',
				'cf65-blocks'
			),
		};
	}
	if ( video?.provider === 'vimeo' ) {
		return {
			status: 'success',
			text: __(
				'Vimeo erkannt. Der Player lädt erst beim Klick, ohne Tracking (dnt).',
				'cf65-blocks'
			),
		};
	}
	if ( positiveInt( attributes.mediaId ) ) {
		return {
			status: 'success',
			text: __( 'Video aus der Mediathek.', 'cf65-blocks' ),
		};
	}
	return {
		status: 'warning',
		text: __(
			'Adresse nicht erkannt: Der Link öffnet sie direkt, ohne Popup. Unterstützt sind YouTube, Vimeo und Videos aus der Mediathek.',
			'cf65-blocks'
		),
	};
}

export default function Edit( { attributes, setAttributes, clientId } ) {
	const { uniqueId, videoUrl, mediaId, imageId } = attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const blockProps = useBlockProps( {
		className: blockClassName( 'video-popup', uniqueId ),
	} );
	const imageSrc = sanitizeUrl( attributes.imageUrl, IMAGE_SCHEMES );
	const hasVideo = Boolean( sanitizeUrl( videoUrl, IMAGE_SCHEMES ) );

	const onSelectVideo = ( media ) =>
		setAttributes( {
			mediaId: positiveInt( media?.id ),
			videoUrl: media?.url,
		} );
	const onSelectVideoUrl = ( next ) =>
		setAttributes( { videoUrl: next, mediaId: undefined } );
	const onSelectImage = ( media ) =>
		setAttributes( {
			imageId: positiveInt( media?.id ),
			imageUrl: media?.url,
			width: positiveInt( media?.width ?? media?.media_details?.width ),
			height: positiveInt(
				media?.height ?? media?.media_details?.height
			),
		} );
	const removeImage = () =>
		setAttributes( {
			imageId: undefined,
			imageUrl: undefined,
			width: undefined,
			height: undefined,
		} );

	const color = ( attr, label ) => ( {
		label,
		value: attributes[ attr ],
		onChange: ( next ) => setAttributes( { [ attr ]: next } ),
	} );

	const notice = sourceNotice( attributes );

	const inspector = (
		<InspectorControls>
			<InspectorTabs
				layout={
					<>
						<PanelBody title={ __( 'Video', 'cf65-blocks' ) }>
							<TextControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								type="url"
								label={ __( 'Adresse', 'cf65-blocks' ) }
								value={ videoUrl ?? '' }
								onChange={ onSelectVideoUrl }
							/>
							{ hasVideo && (
								<Notice
									status={ notice.status }
									isDismissible={ false }
								>
									{ notice.text }
								</Notice>
							) }
							<MediaUploadCheck>
								<MediaUpload
									allowedTypes={ [ 'video' ] }
									value={ mediaId }
									onSelect={ onSelectVideo }
									render={ ( { open } ) => (
										<Button
											variant="secondary"
											onClick={ open }
										>
											{ __(
												'Video aus der Mediathek',
												'cf65-blocks'
											) }
										</Button>
									) }
								/>
							</MediaUploadCheck>
							<TextControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __( 'Beschriftung', 'cf65-blocks' ) }
								help={ __(
									'Für Screenreader, z. B. „Video: Rundgang durch die Werkstatt“.',
									'cf65-blocks'
								) }
								value={ attributes.label ?? '' }
								onChange={ ( next ) =>
									setAttributes( { label: next } )
								}
							/>
							<SelectControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __(
									'Seitenverhältnis',
									'cf65-blocks'
								) }
								value={ attributes.aspectRatio ?? '' }
								options={ RATIO_OPTIONS }
								onChange={ ( next ) =>
									setAttributes( {
										aspectRatio: next || undefined,
									} )
								}
							/>
						</PanelBody>
						<PanelBody
							title={ __( 'Vorschaubild', 'cf65-blocks' ) }
						>
							<MediaUploadCheck>
								<MediaUpload
									allowedTypes={ [ 'image' ] }
									value={ imageId }
									onSelect={ onSelectImage }
									render={ ( { open } ) => (
										<Button
											variant="secondary"
											onClick={ open }
										>
											{ imageSrc
												? __(
														'Bild ersetzen',
														'cf65-blocks'
													)
												: __(
														'Bild wählen',
														'cf65-blocks'
													) }
										</Button>
									) }
								/>
							</MediaUploadCheck>
							{ imageSrc && (
								<Button
									variant="link"
									isDestructive
									onClick={ removeImage }
								>
									{ __( 'Bild entfernen', 'cf65-blocks' ) }
								</Button>
							) }
						</PanelBody>
					</>
				}
				style={
					<>
						<PanelBody
							title={ __( 'Grösse & Form', 'cf65-blocks' ) }
						>
							<LengthControl
								label={ __(
									'Grösse Play-Button',
									'cf65-blocks'
								) }
								value={ attributes.playSize }
								onChange={ ( next ) =>
									setAttributes( { playSize: next } )
								}
							/>
							<LengthControl
								label={ __( 'Eckenradius', 'cf65-blocks' ) }
								value={ attributes.borderRadius }
								onChange={ ( next ) =>
									setAttributes( { borderRadius: next } )
								}
							/>
						</PanelBody>
						<ColorPanel
							title={ __( 'Farben', 'cf65-blocks' ) }
							colorSettings={ [
								color(
									'playColor',
									__( 'Play-Symbol', 'cf65-blocks' )
								),
								color(
									'playBackground',
									__( 'Play-Button', 'cf65-blocks' )
								),
							] }
						/>
					</>
				}
			/>
		</InspectorControls>
	);

	if ( ! hasVideo ) {
		return (
			<>
				{ inspector }
				<div { ...blockProps }>
					<MediaPlaceholder
						icon="video-alt3"
						labels={ {
							title: __( 'Video Popup', 'cf65-blocks' ),
							instructions: __(
								'YouTube- oder Vimeo-Adresse einfügen oder ein Video aus der Mediathek wählen.',
								'cf65-blocks'
							),
						} }
						allowedTypes={ [ 'video' ] }
						onSelect={ onSelectVideo }
						onSelectURL={ onSelectVideoUrl }
					/>
				</div>
			</>
		);
	}

	return (
		<>
			{ inspector }
			<BlockControls group="other">
				<MediaReplaceFlow
					mediaId={ mediaId }
					mediaURL={ videoUrl }
					allowedTypes={ [ 'video' ] }
					onSelect={ onSelectVideo }
					onSelectURL={ onSelectVideoUrl }
					name={ __( 'Video ersetzen', 'cf65-blocks' ) }
				/>
				<MediaReplaceFlow
					mediaId={ imageId }
					mediaURL={ imageSrc ?? undefined }
					allowedTypes={ [ 'image' ] }
					accept="image/*"
					onSelect={ onSelectImage }
					name={ __( 'Vorschaubild', 'cf65-blocks' ) }
				/>
			</BlockControls>

			{ css && <style>{ css }</style> }
			<div { ...blockProps }>
				<div
					className={ LINK_CLASS }
					role="img"
					aria-label={ linkLabel( attributes.label ) }
				>
					{ imageSrc && (
						<img
							src={ imageSrc }
							alt=""
							width={ positiveInt( attributes.width ) }
							height={ positiveInt( attributes.height ) }
						/>
					) }
					<span className={ PLAY_CLASS }>
						<PlayIcon />
					</span>
				</div>
			</div>
		</>
	);
}
