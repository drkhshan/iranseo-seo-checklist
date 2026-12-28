# IranSEO SEO Checklist

**English** | [فارسی](README.fa.md)

A live, Persian and English SEO checklist for WordPress posts, pages, and WooCommerce products. It helps editors review content while they write and keeps editorial checks next to the WordPress editor.

## Features

- 161 checks: 25 automatic content checks and 136 editorial/product checks you can tick off manually.
- Automatic checks for title length, word count, focus-keyword placement, headings, image alt text, links, lists, tables, and slugs.
- A focus-keyword field and a completion score that updates as you edit.
- A settings page to choose enabled content types and title/word-count thresholds.
- Persian and English built in. The default follows the WordPress admin language; the editor language selector can switch to Persian or English and remembers the choice in that browser.
- A gettext template for adding more WordPress locales.
- RTL and mobile-friendly editor panel.

Automatic checks are signals for review, not a ranking guarantee. Checks for content accuracy, expertise, accessibility, and user experience require human review. The plugin does not fetch content from an external service; the focus keyword and manually checked item IDs are stored as WordPress post metadata.

## Requirements

- WordPress 6.2 or newer
- PHP 7.4 or newer
- WooCommerce is optional. The product checklist appears when WooCommerce is active and the product post type is enabled.

## Install

1. Download the ZIP from the [latest release](../../releases/latest) or package the `iranseo-seo-checklist` folder as a ZIP.
2. In WordPress, open **Plugins → Add New Plugin → Upload Plugin**, select the ZIP, and activate it.
3. Open **Settings → SEO Checklist** to choose post types and thresholds.
4. Edit a post, page, or product. The checklist appears below the editor.

You can also copy this folder to `wp-content/plugins/iranseo-seo-checklist/` and activate **چک‌لیست سئوی ایران‌سئو** from the Plugins screen.

## Languages

The editor offers **WordPress language**, **فارسی**, and **English**. Choosing **WordPress language** uses the current WordPress admin locale. Other locales can be added from [`languages/iranseo-seo-checklist.pot`](languages/iranseo-seo-checklist.pot); JavaScript translations should be compiled in the format WordPress expects for `wp_set_script_translations()`.

## Author

**Mehdi Derakhshan** · [IRANSEO.TOP](https://iranseo.top) · [GitHub](https://github.com/drkhshan) · [LinkedIn](https://www.linkedin.com/in/mehdi-derakhshan-ab2160202/)

## License

GPL-2.0-or-later, as declared in the plugin header.
