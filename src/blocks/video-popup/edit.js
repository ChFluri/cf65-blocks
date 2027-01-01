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
	ToggleControl,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';

import {
	BorderShadowPanel,
	CornersControl,
	HoverEffectControl,
} from '../../components/box-panels';
import ColorPanel from '../../components/color-panel';
import { FilterControl } from '../../components/effect-controls';
import IconEffects from '../../components/icon-effects';
import { CropPanel, OverlayPanel, RATIOS } from '../../components/image-panels';
import InspectorTabs from '../../components/inspector-tabs';
import ResponsiveLength from '../../components/responsive-length';
import ResponsiveSelect from '../../components/responsive-select';
import { AlignmentPanel } from '../../components/text-style-panels';
import UpgradedLength from '../../components/upgraded-length';
import { withPanels } from '../../extensions/panels/definitions';
import { useUniqueId } from '../../extensions/unique-id';
import IconPicker from '../../icons/icon-picker';
import { IconSlot } from '../../icons/library';
import { IMAGE_SCHEMES, sanitizeUrl } from '../../security/sanitize';
import useBlockCss from '../../styles/use-block-css';
import { positiveInt } from '../image/save';
import metadata from './block.json';
import { isUploadedVideo, parseVideoUrl } from './provider';
import { LINK_CLASS, PLAY_CLASS, PlayIcon, linkLabel, rootClass } from './save';

const STYLE_MAP = withPanels( metadata ).supports.cf65.styles;

const RATIO_OPTIONS = [
	{ label: '16:9', value: '' },
	{ label: '21:9', value: '21/9' },
	{ label: '4:3', value: '4/3' },
	{ label: '1:1', value: '1/1' },
	{ label: __( '9:16 (hochkant)', 'cf65-blocks' ), value: '9/16' },
];

/**
 * @param {Object} attributes Attribute.
 * @return {boolean} true, wenn der Browser-Player die Datei abspielt.
 */
function isFile( attributes ) {
	const { videoUrl, mediaId } = attributes;
	return (
		! parseVideoUrl( videoUrl ) &&
		( !! positiveInt( mediaId ) ||
			isUploadedVideo( videoUrl, window.location.href ) )
	);
}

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
	if ( isFile( attributes ) ) {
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
	const { uniqueId, videoUrl, mediaId, imageId, icon, buttonOnly } =
		attributes;

	useUniqueId( clientId, uniqueId, setAttributes );

	const css = useBlockCss( uniqueId, STYLE_MAP, attributes );
	const blockProps = useBlockProps( {
		className: rootClass( attributes ),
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

	const props = { attributes, setAttributes };
	const set = ( attribute ) => ( next ) =>
		setAttributes( { [ attribute ]: next } );
	const color = ( attribute, label ) => ( {
		label,
		value: attributes[ attribute ],
		onChange: set( attribute ),
		hover: {
			value: attributes[ `${ attribute }Hover` ],
			onChange: set( `${ attribute }Hover` ),
		},
	} );
	const toggle = ( attribute, label, help ) => (
		<ToggleControl
			__nextHasNoMarginBottom
			label={ label }
			help={ help }
			checked={ !! attributes[ attribute ] }
			onChange={ set( attribute ) }
		/>
	);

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
							{ isFile( attributes ) && (
								<>
									{ toggle(
										'videoLoop',
										__(
											'Endlos wiederholen',
											'cf65-blocks'
										)
									) }
									{ toggle(
										'videoFullscreen',
										__( 'Vollbild erlauben', 'cf65-blocks' )
									) }
									{ toggle(
										'videoDownload',
										__(
											'Herunterladen anbieten',
											'cf65-blocks'
										),
										__(
											'Blendet nur den Knopf im Player aus, kein Kopierschutz. Nicht jeder Browser beachtet das.',
											'cf65-blocks'
										)
									) }
								</>
							) }
						</PanelBody>
						<PanelBody title={ __( 'Vorschau', 'cf65-blocks' ) }>
							{ toggle(
								'buttonOnly',
								__( 'Nur Play-Button zeigen', 'cf65-blocks' ),
								__(
									'Ohne Vorschaubild und ohne Fläche dahinter.',
									'cf65-blocks'
								)
							) }
							{ ! buttonOnly && (
								<>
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
											{ __(
												'Bild entfernen',
												'cf65-blocks'
											) }
										</Button>
									) }
								</>
							) }
						</PanelBody>
						<AlignmentPanel
							{ ...props }
							justify={ false }
							label={ __( 'Ausrichtung', 'cf65-blocks' ) }
						/>
					</>
				}
				style={
					<>
						<PanelBody title={ __( 'Play-Button', 'cf65-blocks' ) }>
							<UpgradedLength
								{ ...props }
								attribute="playSizeResponsive"
								legacy="playSize"
								label={ __(
									'Grösse Play-Button',
									'cf65-blocks'
								) }
							/>
							<IconPicker
								label={ __( 'Eigenes Icon', 'cf65-blocks' ) }
								help={ __(
									'Leer: Play-Dreieck.',
									'cf65-blocks'
								) }
								allowReset
								value={ icon }
								onChange={ set( 'icon' ) }
							/>
							<ResponsiveLength
								{ ...props }
								attribute="iconSize"
								label={ __( 'Icon-Grösse', 'cf65-blocks' ) }
							/>
							<CornersControl
								{ ...props }
								attribute="playRadius"
							/>
							<IconEffects { ...props } />
							<HoverEffectControl { ...props } none />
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
								...( buttonOnly
									? []
									: [
											color(
												'previewBackground',
												__(
													'Fläche der Vorschau',
													'cf65-blocks'
												)
											),
										] ),
							] }
						/>
						<BorderShadowPanel
							{ ...props }
							prefix="play"
							title={ __(
								'Rahmen & Schatten des Play-Buttons',
								'cf65-blocks'
							) }
						/>
						{ ! buttonOnly && (
							<>
								<PanelBody
									title={ __(
										'Grösse & Form der Vorschau',
										'cf65-blocks'
									) }
									initialOpen={ false }
								>
									<ResponsiveLength
										{ ...props }
										attribute="previewWidth"
										label={ __( 'Breite', 'cf65-blocks' ) }
									/>
									<ResponsiveLength
										{ ...props }
										attribute="previewHeight"
										label={ __( 'Höhe', 'cf65-blocks' ) }
									/>
									<ResponsiveSelect
										{ ...props }
										attribute="previewRatio"
										label={ __(
											'Seitenverhältnis',
											'cf65-blocks'
										) }
										options={ RATIOS }
									/>
									<CornersControl { ...props } />
								</PanelBody>
								{ imageSrc && (
									<>
										<CropPanel
											{ ...props }
											src={ imageSrc }
										/>
										<PanelBody
											title={ __(
												'Bildfilter',
												'cf65-blocks'
											) }
											initialOpen={ false }
										>
											<FilterControl
												{ ...props }
												attribute="imageFilter"
												label={ __(
													'Filter',
													'cf65-blocks'
												) }
											/>
										</PanelBody>
									</>
								) }
								<OverlayPanel { ...props } />
								<BorderShadowPanel
									{ ...props }
									prefix="preview"
									title={ __(
										'Rahmen & Schatten der Vorschau',
										'cf65-blocks'
									) }
								/>
							</>
						) }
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
					{ imageSrc && ! buttonOnly && (
						<img
							src={ imageSrc }
							alt=""
							width={ positiveInt( attributes.width ) }
							height={ positiveInt( attributes.height ) }
						/>
					) }
					<span className={ PLAY_CLASS }>
						{ icon ? (
							<IconSlot name={ icon } edit />
						) : (
							<PlayIcon />
						) }
					</span>
				</div>
			</div>
		</>
	);
}
