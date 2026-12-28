<?php
/**
 * Plugin Name: چک‌لیست سئوی ایران‌سئو
 * Plugin URI: https://iranseo.top
 * Description: چک‌لیست حرفه‌ای و زنده برای بهینه‌سازی نوشته‌ها و محصولات؛ شامل بیش از ۱۰۰ معیار سئو.
 * Version: 1.1.0
 * Author: مهدی درخشان
 * Author URI: https://www.linkedin.com/in/mehdi-derakhshan-ab2160202/
 * Text Domain: iranseo-seo-checklist
 * Domain Path: /languages
 * Requires at least: 6.2
 * Requires PHP: 7.4
 */

defined( 'ABSPATH' ) || exit;

final class IranSEO_Seo_Checklist {
	const OPTION = 'iransc_settings';
	const META_MANUAL = '_iransc_manual_checks';
	const META_KEYWORD = '_iransc_focus_keyword';
	const NONCE = 'iransc_save_checklist';

	/** Register plugin hooks. */
	public static function init() {
		add_action( 'init', array( __CLASS__, 'load_textdomain' ) );
		add_action( 'admin_menu', array( __CLASS__, 'add_settings_page' ) );
		add_action( 'admin_init', array( __CLASS__, 'register_settings' ) );
		add_action( 'add_meta_boxes', array( __CLASS__, 'add_meta_box' ) );
		add_action( 'admin_enqueue_scripts', array( __CLASS__, 'enqueue_assets' ) );
		add_action( 'save_post', array( __CLASS__, 'save_meta_box' ) );
		add_action( 'init', array( __CLASS__, 'register_meta' ), 20 );
	}

	/** Load translations installed with WordPress. */
	public static function load_textdomain() {
		load_plugin_textdomain( 'iranseo-seo-checklist', false, dirname( plugin_basename( __FILE__ ) ) . '/languages' );
	}

	/** Use a bundled English fallback and WordPress translations for other locales. */
	private static function text( $persian, $english ) {
		return 0 === strpos( determine_locale(), 'en' ) ? $english : __( $persian, 'iranseo-seo-checklist' );
	}

	/** Default options, merged with saved values. */
	private static function settings() {
		$defaults = array(
			'post_types' => array( 'post', 'page', 'product' ),
			'min_words' => 600,
			'min_title' => 30,
			'max_title' => 60,
		);
		$saved = get_option( self::OPTION, array() );
		return wp_parse_args( is_array( $saved ) ? $saved : array(), $defaults );
	}

	/** Add the settings screen. */
	public static function add_settings_page() {
		add_options_page( self::text( 'چک‌لیست سئو ایران‌سئو', 'IranSEO SEO Checklist' ), self::text( 'چک‌لیست سئو', 'SEO Checklist' ), 'manage_options', 'iransc-settings', array( __CLASS__, 'render_settings_page' ) );
	}

	/** Register sanitized settings. */
	public static function register_settings() {
		register_setting( 'iransc_settings_group', self::OPTION, array( 'sanitize_callback' => array( __CLASS__, 'sanitize_settings' ) ) );
	}

	/** Sanitize settings submitted by an administrator. */
	public static function sanitize_settings( $input ) {
		$input = is_array( $input ) ? $input : array();
		$available = get_post_types( array( 'show_ui' => true ), 'names' );
		$types = isset( $input['post_types'] ) && is_array( $input['post_types'] ) ? array_map( 'sanitize_key', $input['post_types'] ) : array();
		$types = array_values( array_intersect( $types, $available ) );
		return array(
			'post_types' => $types,
			'min_words' => isset( $input['min_words'] ) ? min( 10000, max( 1, absint( $input['min_words'] ) ) ) : 600,
			'min_title' => isset( $input['min_title'] ) ? min( 200, max( 1, absint( $input['min_title'] ) ) ) : 30,
			'max_title' => isset( $input['max_title'] ) ? min( 200, max( 2, absint( $input['max_title'] ) ) ) : 60,
		);
	}

	/** Render a compact, RTL settings page. */
	public static function render_settings_page() {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}
		$settings = self::settings();
		$post_types = get_post_types( array( 'show_ui' => true ), 'objects' );
		?>
		<div class="wrap iransc-settings">
			<div class="iransc-settings-hero"><span class="iransc-logo-mark">✓</span><div><p class="iransc-eyebrow">IRANSEO.TOP · <?php echo esc_html( self::text( 'ابزار محتوای بهتر', 'Better content tools' ) ); ?></p><h1><?php echo esc_html( self::text( 'تنظیمات چک‌لیست سئو', 'SEO checklist settings' ) ); ?></h1><p><?php echo esc_html( self::text( 'معیارها هنگام ویرایش محتوا زنده بررسی می‌شوند. موارد کیفی را خودتان تیک بزنید.', 'Checks run while you edit. Review qualitative items yourself.' ) ); ?></p></div></div>
			<form action="options.php" method="post">
				<?php settings_fields( 'iransc_settings_group' ); ?>
				<div class="iransc-settings-card"><h2><?php echo esc_html( self::text( 'نوع محتوا', 'Content types' ) ); ?></h2><p><?php echo esc_html( self::text( 'چک‌لیست برای کدام بخش‌های سایت نمایش داده شود؟', 'Choose where the checklist should appear.' ) ); ?></p><div class="iransc-type-grid">
					<?php foreach ( $post_types as $type ) : if ( ! $type->public && 'product' !== $type->name ) { continue; } ?>
						<label><input type="checkbox" name="<?php echo esc_attr( self::OPTION ); ?>[post_types][]" value="<?php echo esc_attr( $type->name ); ?>" <?php checked( in_array( $type->name, $settings['post_types'], true ) ); ?>> <span><?php echo esc_html( $type->labels->singular_name ); ?></span></label>
					<?php endforeach; ?>
				</div></div>
				<div class="iransc-settings-card"><h2><?php echo esc_html( self::text( 'آستانه‌های محتوایی', 'Content thresholds' ) ); ?></h2><p><?php echo esc_html( self::text( 'این مقادیر فقط برای نمایش وضعیت چک‌لیست هستند و کیفیت رتبه را تضمین نمی‌کنند.', 'These values guide the checklist and do not guarantee rankings.' ) ); ?></p><div class="iransc-fields">
					<label><?php echo esc_html( self::text( 'حداقل تعداد واژه', 'Minimum word count' ) ); ?> <input type="number" min="1" max="10000" name="<?php echo esc_attr( self::OPTION ); ?>[min_words]" value="<?php echo esc_attr( $settings['min_words'] ); ?>"></label>
					<label><?php echo esc_html( self::text( 'حداقل طول عنوان (کاراکتر)', 'Minimum title length (characters)' ) ); ?> <input type="number" min="1" max="200" name="<?php echo esc_attr( self::OPTION ); ?>[min_title]" value="<?php echo esc_attr( $settings['min_title'] ); ?>"></label>
					<label><?php echo esc_html( self::text( 'حداکثر طول عنوان (کاراکتر)', 'Maximum title length (characters)' ) ); ?> <input type="number" min="2" max="200" name="<?php echo esc_attr( self::OPTION ); ?>[max_title]" value="<?php echo esc_attr( $settings['max_title'] ); ?>"></label>
				</div></div>
				<?php submit_button( self::text( 'ذخیره تنظیمات', 'Save settings' ), 'primary iransc-save' ); ?>
			</form>
			<footer class="iransc-credit"><?php echo esc_html( self::text( 'ساخته‌شده توسط', 'Made by' ) ); ?> <strong><?php echo esc_html( self::text( 'مهدی درخشان', 'Mehdi Derakhshan' ) ); ?></strong><span>·</span><a href="https://iranseo.top" target="_blank" rel="noopener noreferrer">IRANSEO.TOP</a><span>·</span><a href="https://github.com/drkhshan" target="_blank" rel="noopener noreferrer">GitHub</a><span>·</span><a href="https://www.linkedin.com/in/mehdi-derakhshan-ab2160202/" target="_blank" rel="noopener noreferrer">LinkedIn</a></footer>
		</div>
		<?php
	}

	/** Register post metadata for the block editor and REST API. */
	public static function register_meta() {
		$types = self::settings()['post_types'];
		foreach ( $types as $type ) {
			if ( ! post_type_exists( $type ) ) {
				continue;
			}
			register_post_meta( $type, self::META_MANUAL, array(
				'type' => 'array', 'single' => true, 'show_in_rest' => array( 'schema' => array( 'type' => 'array', 'items' => array( 'type' => 'integer' ), 'default' => array() ) ),
				'sanitize_callback' => array( __CLASS__, 'sanitize_manual_checks' ), 'auth_callback' => static function( $allowed, $meta_key, $object_id ) { return current_user_can( 'edit_post', $object_id ); },
			) );
			register_post_meta( $type, self::META_KEYWORD, array(
				'type' => 'string', 'single' => true, 'show_in_rest' => true, 'sanitize_callback' => 'sanitize_text_field',
				'auth_callback' => static function( $allowed, $meta_key, $object_id ) { return current_user_can( 'edit_post', $object_id ); },
			) );
		}
	}

	/** Sanitize checklist item IDs. */
	public static function sanitize_manual_checks( $value ) {
		return is_array( $value ) ? array_values( array_unique( array_filter( array_map( 'absint', $value ) ) ) ) : array();
	}

	/** Add checklist below the content editor for configured post types. */
	public static function add_meta_box() {
		foreach ( self::settings()['post_types'] as $type ) {
			if ( post_type_exists( $type ) ) {
			add_meta_box( 'iransc-seo-checklist', self::text( 'چک‌لیست سئوی ایران‌سئو', 'IranSEO SEO Checklist' ), array( __CLASS__, 'render_meta_box' ), $type, 'normal', 'low' );
			}
		}
	}

	/** Render the editor checklist shell. */
	public static function render_meta_box( $post ) {
		$settings = self::settings();
		$manual = self::sanitize_manual_checks( get_post_meta( $post->ID, self::META_MANUAL, true ) );
		$keyword = get_post_meta( $post->ID, self::META_KEYWORD, true );
		wp_nonce_field( self::NONCE, 'iransc_nonce' );
		?>
		<div class="iransc-editor" dir="<?php echo is_rtl() ? 'rtl' : 'ltr'; ?>" data-site-direction="<?php echo is_rtl() ? 'rtl' : 'ltr'; ?>" data-min-words="<?php echo esc_attr( $settings['min_words'] ); ?>" data-min-title="<?php echo esc_attr( $settings['min_title'] ); ?>" data-max-title="<?php echo esc_attr( $settings['max_title'] ); ?>" data-post-type="<?php echo esc_attr( $post->post_type ); ?>">
			<div class="iransc-editor-head"><div class="iransc-editor-brand"><span class="iransc-logo-mark">✓</span><div><strong data-i18n="brand">بررسی سئو</strong><small data-i18n="subtitle">چک‌لیست زنده محتوا</small></div></div><div class="iransc-head-tools"><label class="iransc-language-label"><span data-i18n="language">زبان</span><select class="iransc-language" aria-label="زبان چک‌لیست"><option value="site">زبان وردپرس</option><option value="fa">فارسی</option><option value="en">English</option></select></label><div class="iransc-score"><strong class="iransc-score-value">۰٪</strong><span data-i18n="completed">تکمیل‌شده</span></div></div></div>
			<div class="iransc-progress"><span></span></div>
			<div class="iransc-keyword-row"><label for="iransc-focus-keyword" data-i18n="focusKeyword">عبارت کلیدی هدف</label><input id="iransc-focus-keyword" type="text" value="<?php echo esc_attr( $keyword ); ?>" placeholder="مثلاً: خرید کفش ورزشی" autocomplete="off"><span data-i18n="keywordHelp">برای بررسی حضور عبارت در عنوان و محتوا</span></div>
			<div class="iransc-summary"><span class="iransc-summary-text">در حال آماده‌سازی معیارها…</span><button type="button" class="iransc-expand-all" data-i18n="expand">باز کردن همه بخش‌ها</button></div>
			<div class="iransc-groups"></div>
			<input type="hidden" class="iransc-manual-data" value="<?php echo esc_attr( wp_json_encode( $manual ) ); ?>">
			<p class="iransc-note" data-i18n="note">بررسی‌های خودکار راهنما هستند؛ کیفیت، صحت و تجربه واقعی کاربر را خودتان ارزیابی کنید. تکمیل چک‌لیست تضمین رتبه در نتایج جست‌وجو نیست.</p>
			<div class="iransc-editor-credit">تهیه‌شده توسط <strong>مهدی درخشان</strong> · <a href="https://iranseo.top" target="_blank" rel="noopener noreferrer">IRANSEO.TOP</a> · <a href="https://github.com/drkhshan" target="_blank" rel="noopener noreferrer">گیت‌هاب</a> · <a href="https://www.linkedin.com/in/mehdi-derakhshan-ab2160202/" target="_blank" rel="noopener noreferrer">لینکدین</a></div>
		</div>
		<?php
	}

	/** Save metadata for the classic editor; block editor also syncs via registered REST metadata. */
	public static function save_meta_box( $post_id ) {
		if ( ! isset( $_POST['iransc_nonce'] ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['iransc_nonce'] ) ), self::NONCE ) ) {
			return;
		}
		if ( ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) || wp_is_post_revision( $post_id ) || ! current_user_can( 'edit_post', $post_id ) ) {
			return;
		}
		if ( isset( $_POST['iransc_manual_checks'] ) ) {
			$raw = json_decode( sanitize_text_field( wp_unslash( $_POST['iransc_manual_checks'] ) ), true );
			update_post_meta( $post_id, self::META_MANUAL, self::sanitize_manual_checks( $raw ) );
		}
		if ( isset( $_POST['iransc_focus_keyword'] ) ) {
			update_post_meta( $post_id, self::META_KEYWORD, sanitize_text_field( wp_unslash( $_POST['iransc_focus_keyword'] ) ) );
		}
	}

	/** Load assets only on settings and supported post editor screens. */
	public static function enqueue_assets( $hook ) {
		$settings = self::settings();
		if ( 'settings_page_iransc-settings' === $hook ) {
			wp_enqueue_style( 'iransc-admin', plugin_dir_url( __FILE__ ) . 'assets/admin.css', array(), '1.1.0' );
			return;
		}
		if ( ! in_array( $hook, array( 'post.php', 'post-new.php' ), true ) ) {
			return;
		}
		$screen = get_current_screen();
		if ( ! $screen || ! in_array( $screen->post_type, $settings['post_types'], true ) ) {
			return;
		}
		wp_enqueue_style( 'iransc-admin', plugin_dir_url( __FILE__ ) . 'assets/admin.css', array(), '1.1.0' );
		wp_enqueue_script( 'iransc-editor', plugin_dir_url( __FILE__ ) . 'assets/checklist.js', array( 'wp-data', 'wp-dom-ready', 'wp-i18n' ), '1.1.0', true );
		wp_set_script_translations( 'iransc-editor', 'iranseo-seo-checklist', plugin_dir_path( __FILE__ ) . 'languages' );
	}
}

IranSEO_Seo_Checklist::init();
