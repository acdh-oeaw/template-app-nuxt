import { createUrl, isNonEmptyString } from "@acdh-oeaw/lib";
import { test as base } from "@playwright/test";

import { defaultLocale, type Locale } from "#/app/config/i18n.config.ts";
import { type AccessibilityScanner, createAccessibilityScanner } from "#/e2e/lib/fixtures/a11y.ts";
import { createI18n, type I18n, type WithI18n } from "#/e2e/lib/fixtures/i18n.ts";
import { ImprintPage } from "#/e2e/lib/fixtures/imprint-page.ts";
import { IndexPage } from "#/e2e/lib/fixtures/index-page.ts";

interface Fixtures {
	// oxlint-disable-next-line typescript/no-invalid-void-type -- the fixture does not provide a value.
	beforeEachTest: void;

	createAccessibilityScanner: () => Promise<AccessibilityScanner>;
	createI18n: (locale?: Locale) => Promise<I18n>;
	createImprintPage: (locale?: Locale) => Promise<WithI18n<{ imprintPage: ImprintPage }>>;
	createIndexPage: (locale?: Locale) => Promise<WithI18n<{ indexPage: IndexPage }>>;
}

export const test = base.extend<Fixtures>({
	/** @see {@link https://playwright.dev/docs/test-fixtures#adding-global-beforeeachaftereach-hooks} */
	beforeEachTest: [
		async ({ context }, use) => {
			const baseUrl = process.env.NUXT_PUBLIC_APP_MATOMO_BASE_URL;

			if (isNonEmptyString(baseUrl)) {
				/**
				 * If we were to block loading the actual matomo javascript snippet, we would need to check
				 * if `windows._paq` was pushed to (because no requests to `matomo.php` would be
				 * dispatched).
				 */
				// const scriptUrl = String(createUrl({ baseUrl: baseUrl, pathname: "/matomo.js" }));

				// await context.route(scriptUrl, (route) => {
				// 	return route.fulfill({ status: 200, body: "" });
				// });

				const trackingUrl = String(createUrl({ baseUrl, pathname: "/matomo.php**" }));

				await context.route(trackingUrl, (route) => route.fulfill({ status: 204, body: "" }));
			}

			await use();
		},
		{ auto: true },
	],

	async createAccessibilityScanner({ page }, use) {
		await use(() => createAccessibilityScanner(page));
	},

	async createI18n({ page }, use) {
		await use((locale = defaultLocale) => createI18n(page, locale));
	},

	async createImprintPage({ page }, use) {
		async function createImprintPage(locale = defaultLocale) {
			const i18n = await createI18n(page, locale);
			const imprintPage = new ImprintPage(page, locale, i18n);
			return { i18n, imprintPage };
		}

		await use(createImprintPage);
	},

	async createIndexPage({ page }, use) {
		async function createIndexPage(locale = defaultLocale) {
			const i18n = await createI18n(page, locale);
			const indexPage = new IndexPage(page, locale, i18n);
			return { i18n, indexPage };
		}

		await use(createIndexPage);
	},
});

export { expect } from "@playwright/test";
