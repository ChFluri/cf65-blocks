/**
 * Bildgrösse aus der Mediathek (Vorschaubild, Mittel, Gross, Original).
 */
import { SelectControl } from '@wordpress/components';
import { store as coreStore } from '@wordpress/core-data';
import { useSelect } from '@wordpress/data';
import { store as blockEditorStore } from '@wordpress/block-editor';
import { __ } from '@wordpress/i18n';

/**
 * @param {Object}                  props
 * @param {Object}                  props.attributes    Attribute.
 * @param {(attrs: Object) => void} props.setAttributes Setter.
 * @return {Element|null} Auswahl; null ohne Bild aus der Mediathek.
 */
export default function SizeControl( { attributes, setAttributes } ) {
	const { id, url } = attributes;
	const { sizes, names } = useSelect(
		( select ) => ( {
			sizes: id
				? select( coreStore ).getMedia( id, { context: 'view' } )
						?.media_details?.sizes
				: undefined,
			names: select( blockEditorStore ).getSettings().imageSizes,
		} ),
		[ id ]
	);
	const options = Object.entries( sizes ?? {} )
		.filter( ( [ , size ] ) => size.source_url )
		.map( ( [ slug, size ] ) => ( {
			label: `${
				names?.find( ( item ) => item.slug === slug )?.name ?? slug
			} (${ size.width } × ${ size.height })`,
			value: slug,
		} ) );
	if ( options.length < 2 ) {
		return null;
	}
	const current = options.find(
		( { value } ) => sizes[ value ].source_url === url
	);
	return (
		<SelectControl
			__nextHasNoMarginBottom
			__next40pxDefaultSize
			label={ __( 'Bildgrösse', 'cf65-blocks' ) }
			help={ __(
				'Datei, die geladen wird. Der Browser wählt bei Bildern aus der Mediathek selbst eine passende kleinere.',
				'cf65-blocks'
			) }
			value={ current?.value ?? '' }
			options={
				current
					? options
					: [
							{
								label: __( 'Wie eingefügt', 'cf65-blocks' ),
								value: '',
							},
							...options,
						]
			}
			onChange={ ( slug ) => {
				const size = sizes[ slug ];
				if ( size ) {
					setAttributes( {
						url: size.source_url,
						width: size.width,
						height: size.height,
					} );
				}
			} }
		/>
	);
}
