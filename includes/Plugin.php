<?php
/**
 * Plugin-Bootstrap.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks;

use Cf65\Blocks\Advanced\AdvancedRenderer;
use Cf65\Blocks\Blocks\AccordionRenderer;
use Cf65\Blocks\Blocks\CarouselRenderer;
use Cf65\Blocks\Blocks\CountdownRenderer;
use Cf65\Blocks\Blocks\ExpandRenderer;
use Cf65\Blocks\Blocks\ImageRenderer;
use Cf65\Blocks\Blocks\MapRenderer;
use Cf65\Blocks\Blocks\RevealRenderer;
use Cf65\Blocks\Blocks\ScrollerRenderer;
use Cf65\Blocks\Blocks\Registry;
use Cf65\Blocks\Blocks\SeparatorRenderer;
use Cf65\Blocks\Blocks\TabsRenderer;
use Cf65\Blocks\Blocks\TocRenderer;
use Cf65\Blocks\Blocks\VideoPopupRenderer;
use Cf65\Blocks\Cli\BenchCommand;
use Cf65\Blocks\Cli\SettingsCommand;
use Cf65\Blocks\Conditions\ConditionalDisplay;
use Cf65\Blocks\Conditions\ConditionRegistry;
use Cf65\Blocks\Conditions\Evaluator;
use Cf65\Blocks\Convert\RestController as ConvertRestController;
use Cf65\Blocks\Debug\DebugMode;
use Cf65\Blocks\Dynamic\DynamicRegistry;
use Cf65\Blocks\Dynamic\DynamicRenderer;
use Cf65\Blocks\I18n\Translations;
use Cf65\Blocks\Icons\CustomIcons;
use Cf65\Blocks\Icons\FontAwesome;
use Cf65\Blocks\Icons\IconRenderer;
use Cf65\Blocks\Posts\PostsRenderer;
use Cf65\Blocks\Posts\RestController as PostsRestController;
use Cf65\Blocks\Posts\SortFields;
use Cf65\Blocks\Dynamic\Resolver;
use Cf65\Blocks\Dynamic\RestController;
use Cf65\Blocks\Security\AttributeGuard;
use Cf65\Blocks\Settings\BlockCss;
use Cf65\Blocks\Settings\BlockStyles;
use Cf65\Blocks\Settings\GlobalStyles;
use Cf65\Blocks\Settings\RoleManager;
use Cf65\Blocks\Settings\SettingsPage;
use Cf65\Blocks\Styles\CssCache;
use Cf65\Blocks\Patterns\Patterns;
use Cf65\Blocks\Styles\CssGenerator;
use Cf65\Blocks\Styles\Panels;
use Cf65\Blocks\Styles\StyleRenderer;

/**
 * Startet die Plugin-Dienste.
 */
final class Plugin {

	/**
	 * Verhindert doppeltes Booten.
	 *
	 * @var bool
	 */
	private static bool $booted = false;

	/**
	 * Einstiegspunkt (Hook `plugins_loaded`).
	 */
	public static function boot(): void {
		if ( self::$booted ) {
			return;
		}
		self::$booted = true;

		$registry   = new DynamicRegistry();
		$resolver   = new Resolver( $registry );
		$sort       = new SortFields( $registry );
		$conditions = new ConditionRegistry();

		( new Translations( PLUGIN_FILE ) )->register_hooks();
		( new DebugMode() )->register_hooks();
		( new Panels() )->register_hooks();
		( new Registry( PLUGIN_DIR ) )->register_hooks();
		( new SeparatorRenderer() )->register_hooks();
		( new AccordionRenderer() )->register_hooks();
		( new TabsRenderer() )->register_hooks();
		( new ExpandRenderer() )->register_hooks();
		( new RevealRenderer() )->register_hooks();
		( new CountdownRenderer() )->register_hooks();
		( new CarouselRenderer() )->register_hooks();
		( new ScrollerRenderer() )->register_hooks();
		( new VideoPopupRenderer() )->register_hooks();
		( new ImageRenderer() )->register_hooks();
		( new MapRenderer( PLUGIN_FILE ) )->register_hooks();
		( new TocRenderer() )->register_hooks();
		( new PostsRenderer( $sort ) )->register_hooks();
		( new PostsRestController( $sort ) )->register_hooks();
		( new IconRenderer() )->register_hooks();
		( new CustomIcons() )->register_hooks();
		( new FontAwesome() )->register_hooks();
		( new AdvancedRenderer( PLUGIN_FILE ) )->register_hooks();
		( new BlockStyles() )->register_hooks();
		( new GlobalStyles() )->register_hooks();
		( new RoleManager() )->register_hooks();
		( new BlockCss() )->register_hooks();
		( new Patterns( PLUGIN_DIR . '/patterns', \plugins_url( 'assets/example/', PLUGIN_FILE ) ) )->register_hooks();
		( new SettingsPage( PLUGIN_FILE ) )->register_hooks();
		( new ConvertRestController() )->register_hooks();
		( new StyleRenderer( new CssGenerator(), null, new CssCache() ) )->register_hooks();
		( new DynamicRenderer( $resolver ) )->register_hooks();
		( new RestController( $resolver ) )->register_hooks();
		( new AttributeGuard() )->register_hooks();
		( new ConditionalDisplay( new Evaluator( $resolver, $conditions ), $conditions ) )->register_hooks();

		if ( \defined( 'WP_CLI' ) && \WP_CLI ) {
			\WP_CLI::add_command( 'cf65', BenchCommand::class );
			\WP_CLI::add_command( 'cf65 settings', SettingsCommand::class );
		}

		/**
		 * Wird ausgelöst, nachdem cf65 Blocks gebootet hat.
		 *
		 * Erweiterungen (eigene Provider, Bedingungen) registrieren sich hier.
		 */
		\do_action( 'cf65_blocks/loaded' );
	}

	/**
	 * URL zu einer Datei im Plugin-Verzeichnis.
	 *
	 * @param string $path Relativer Pfad.
	 */
	public static function url( string $path = '' ): string {
		return \plugins_url( \ltrim( $path, '/' ), PLUGIN_FILE );
	}
}
