// @vitest-environment jsdom

/**
 * Basis-Stile gegen Element-Regeln des Themes (Blocksy: `ul` mit Einzug,
 * `a` mit eigener Farbe). Das Theme steht hier bewusst NACH dem Plugin: Die
 * Stile müssen über die Spezifität gewinnen, nicht über die Reihenfolge.
 */
import { join } from 'node:path';

import { compile } from 'sass';
import { afterEach, describe, expect, it } from 'vitest';

import postsMetadata from '../../blocks/posts/block.json';
import { generateCss } from '../generator';

const THEME =
	'ul { padding-left: 40px; padding-inline-start: 40px; } a { color: rgb(0, 0, 255); text-decoration: underline; } h3 { color: rgb(0, 128, 0); }';

const css = ( block ) =>
	compile( join( __dirname, `../../blocks/${ block }/style.scss` ) ).css;

/**
 * @param {string}   html   Markup.
 * @param {string[]} styles Stylesheets in Ladereihenfolge.
 */
function render( html, ...styles ) {
	document.head.innerHTML = styles
		.map( ( style ) => `<style>${ style }</style>` )
		.join( '' );
	document.body.innerHTML = html;
}

const style = ( selector ) =>
	window.getComputedStyle( document.querySelector( selector ) );

const POSTS =
	'<div class="cf65-posts cf65-test01"><ul class="cf65-posts__grid"><li><h3 class="cf65-posts__title"><a href="#">T</a></h3><a class="cf65-posts__button" href="#">W</a></li></ul></div>';

afterEach( () => {
	document.head.innerHTML = '';
	document.body.innerHTML = '';
} );

describe( 'Basis-Stile gegen das Theme', () => {
	it( 'Social Buttons: kein Einzug', () => {
		render(
			'<ul class="cf65-social-buttons"></ul>',
			css( 'social-buttons' ),
			THEME
		);
		expect( style( 'ul' ).paddingInlineStart ).toBe( '0px' );
	} );

	it( 'Beiträge: kein Einzug, gesetzte Farben gewinnen', () => {
		const block = generateCss(
			'test01',
			postsMetadata.supports.cf65.styles,
			{
				titleColor: '#ff0000',
				buttonColor: '#ff00ff',
			}
		);
		render( POSTS, css( 'posts' ), block, THEME );
		expect( style( 'ul' ).paddingLeft ).toBe( '0px' );
		expect( style( '.cf65-posts__title a' ).color ).toBe(
			'rgb(255, 0, 0)'
		);
		expect( style( '.cf65-posts__button' ).color ).toBe(
			'rgb(255, 0, 255)'
		);
	} );

	it( 'Beiträge ohne Farben: Titel wie Überschrift, Button wie Link', () => {
		render( POSTS, css( 'posts' ), THEME );
		expect( style( '.cf65-posts__title a' ).color ).toBe(
			'rgb(0, 128, 0)'
		);
		expect( style( '.cf65-posts__button' ).color ).toBe( 'rgb(0, 0, 255)' );
	} );
} );
