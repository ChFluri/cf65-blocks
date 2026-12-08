/**
 * Tab „Farben“: globale Palette.
 */
import {
	Button,
	ColorIndicator,
	ColorPicker,
	Dropdown,
	TextControl,
} from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

import { COLOR_VARIABLE, colorSlug } from './colors';

/**
 * @param {Object}                props
 * @param {Array}                 props.colors   Farben.
 * @param {(next: Array) => void} props.onChange Setter.
 * @return {Element} Tab.
 */
export default function ColorsTab( { colors, onChange } ) {
	const [ name, setName ] = useState( '' );
	const update = ( index, changes ) =>
		onChange(
			colors.map( ( color, i ) =>
				i === index ? { ...color, ...changes } : color
			)
		);
	const add = ( event ) => {
		event.preventDefault();
		if ( ! name.trim() ) {
			return;
		}
		onChange( [
			...colors,
			{
				slug: colorSlug(
					name,
					colors.map( ( { slug } ) => slug )
				),
				name: name.trim(),
				color: '#1e1e1e',
			},
		] );
		setName( '' );
	};
	const remove = ( index ) => {
		const question = __(
			'Farbe entfernen? Blöcke, die sie verwenden, verlieren diese Farbe.',
			'cf65-blocks'
		);
		// eslint-disable-next-line no-alert -- Bewusste Rückfrage.
		if ( window.confirm( question ) ) {
			onChange( colors.filter( ( color, i ) => i !== index ) );
		}
	};

	return (
		<>
			<p>
				{ __(
					'Diese Farben erscheinen in der Farbauswahl aller Blöcke. Eine Änderung wirkt sofort auf der ganzen Website.',
					'cf65-blocks'
				) }
			</p>
			<ul className="cf65-settings__colors">
				{ colors.map( ( color, index ) => (
					<li key={ color.slug }>
						<Dropdown
							renderToggle={ ( { isOpen, onToggle } ) => (
								<Button
									variant="secondary"
									aria-expanded={ isOpen }
									aria-label={ `${ __(
										'Farbe wählen:',
										'cf65-blocks'
									) } ${ color.name }` }
									onClick={ onToggle }
								>
									<ColorIndicator
										colorValue={ color.color }
									/>
								</Button>
							) }
							renderContent={ () => (
								<ColorPicker
									color={ color.color }
									enableAlpha
									onChange={ ( next ) =>
										update( index, { color: next } )
									}
								/>
							) }
						/>
						<TextControl
							__nextHasNoMarginBottom
							__next40pxDefaultSize
							label={ __( 'Name', 'cf65-blocks' ) }
							hideLabelFromVision
							value={ color.name }
							onChange={ ( next ) =>
								update( index, { name: next } )
							}
						/>
						<code>{ `var(${ COLOR_VARIABLE }${ color.slug })` }</code>
						<Button
							variant="tertiary"
							isDestructive
							onClick={ () => remove( index ) }
						>
							{ __( 'Entfernen', 'cf65-blocks' ) }
						</Button>
					</li>
				) ) }
			</ul>
			<form className="cf65-settings__add" onSubmit={ add }>
				<TextControl
					__nextHasNoMarginBottom
					__next40pxDefaultSize
					label={ __( 'Neue Farbe', 'cf65-blocks' ) }
					placeholder={ __( 'z. B. Primär', 'cf65-blocks' ) }
					value={ name }
					onChange={ setName }
				/>
				<Button __next40pxDefaultSize variant="secondary" type="submit">
					{ __( 'Farbe hinzufügen', 'cf65-blocks' ) }
				</Button>
			</form>
		</>
	);
}
