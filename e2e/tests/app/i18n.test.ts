import { createUrl } from "@acdh-oeaw/lib";

import { locales } from "#/app/config/i18n.config.ts";
import { expect, test } from "#/e2e/lib/test.ts";

const baseUrl = process.env.NUXT_PUBLIC_APP_BASE_URL!;

function createAbsoluteUrl(pathname: string) {
	return String(createUrl({ baseUrl, pathname }));
}

test.describe("i18n", () => {
	test.describe("should redirect root route to preferred locale", () => {
		test.use({ locale: "en" });

		test("with default locale", async ({ page }) => {
			await page.goto("/");
			await expect(page).toHaveURL("/en");
		});
	});

	test.describe("should redirect root route to preferred locale", () => {
		test.use({ locale: "de" });

		test("with supported locale", async ({ page }) => {
			await page.goto("/");
			await expect(page).toHaveURL("/de");
		});
	});

	test.describe("should redirect root route to preferred locale", () => {
		test.use({ locale: "fr" });

		test("with unsupported locale", async ({ page }) => {
			await page.goto("/");
			await expect(page).toHaveURL("/en");
		});
	});

	test("should display not-found page for unknown locale", async ({ createI18n, page }) => {
		const i18n = await createI18n("en");
		const response = await page.goto("/unknown");
		expect(response?.status()).toBe(404);
		await expect(page.getByRole("heading", { name: i18n.t("NotFoundPage.title") })).toBeVisible();
		/** The error page renders inside the default layout. */
		await expect(
			page.getByRole("navigation", { name: i18n.t("AppHeader.navigation-main") }),
		).toBeVisible();
		await expect(
			page.getByRole("navigation", { name: i18n.t("AppFooter.navigation-secondary") }),
		).toBeVisible();
	});

	test("should display localised not-found page for unknown pathname", async ({
		createI18n,
		page,
	}) => {
		const i18n = await createI18n("de");
		const response = await page.goto("/de/unknown");
		expect(response?.status()).toBe(404);
		// oxlint-disable-next-line playwright/no-raw-locators
		await expect(page.locator("html")).toHaveAttribute("lang", "de");
		await expect(page.getByRole("heading", { name: i18n.t("NotFoundPage.title") })).toBeVisible();
		/** The error page renders inside the default layout. */
		await expect(
			page.getByRole("navigation", { name: i18n.t("AppHeader.navigation-main") }),
		).toBeVisible();
		await expect(
			page.getByRole("navigation", { name: i18n.t("AppFooter.navigation-secondary") }),
		).toBeVisible();
	});

	test("should support switching locale", async ({ createImprintPage, createI18n, page }) => {
		const { imprintPage, i18n: i18nDe } = await createImprintPage("de");
		await imprintPage.goto();

		await expect(page).toHaveURL("/de/imprint");
		await expect(page.getByRole("heading", { name: i18nDe.t("ImprintPage.title") })).toBeVisible();
		await expect(page).toHaveTitle(
			[i18nDe.t("ImprintPage.meta.title"), i18nDe.t("DefaultLayout.meta.title")].join(" | "),
		);

		await page.getByRole("link", { name: "EN English" }).click();

		const i18nEn = await createI18n("en");

		await expect(page).toHaveURL("/en/imprint");
		await expect(page.getByRole("heading", { name: i18nEn.t("ImprintPage.title") })).toBeVisible();
		await expect(page).toHaveTitle(
			[i18nEn.t("ImprintPage.meta.title"), i18nEn.t("DefaultLayout.meta.title")].join(" | "),
		);
	});

	test("should mark current locale, and keep focus when switching locale", async ({
		createI18n,
		createIndexPage,
		page,
	}) => {
		const { indexPage, i18n: i18nEn } = await createIndexPage("en");
		await indexPage.goto();
		/** Only rendered after the page has hydrated. */
		await expect(
			page.getByRole("radio", { name: i18nEn.t("ColorSchemeSwitcher.color-schemes.system") }),
		).toBeEnabled();

		const switcherEn = page.getByRole("navigation", { name: i18nEn.t("LocaleSwitcher.label") });
		await expect(switcherEn.getByRole("link", { name: "EN English" })).toHaveAttribute(
			"aria-current",
			"page",
		);
		const link = switcherEn.getByRole("link", { name: "DE Deutsch" });
		await expect(link).not.toHaveAttribute("aria-current");
		await link.press("Enter");

		const i18nDe = await createI18n("de");
		await expect(page).toHaveURL("/de");
		await expect(page.getByRole("heading", { name: i18nDe.t("IndexPage.title") })).toBeVisible();

		const switcherDe = page.getByRole("navigation", { name: i18nDe.t("LocaleSwitcher.label") });
		const currentLink = switcherDe.getByRole("link", { name: "DE Deutsch" });
		await expect(currentLink).toBeFocused();
		await expect(currentLink).toHaveAttribute("aria-current", "page");
		await expect(switcherDe.getByRole("link", { name: "EN English" })).not.toHaveAttribute(
			"aria-current",
		);
	});

	test("should set alternate links in link tags", async ({ page }) => {
		const pathnames = ["", "/imprint"];

		for (const pathname of pathnames) {
			for (const locale of locales) {
				await page.goto(`/${locale}${pathname}`);

				// oxlint-disable-next-line playwright/no-raw-locators
				const links = await page
					.locator('link[rel="alternate"]')
					.evaluateAll((elements) =>
						elements.map((element) => [
							element.getAttribute("hreflang"),
							element.getAttribute("href"),
						]),
					);

				expect(links).toStrictEqual(
					expect.arrayContaining([
						["de", createAbsoluteUrl(`/de${pathname}`)],
						["en", createAbsoluteUrl(`/en${pathname}`)],
						["x-default", createAbsoluteUrl(`/en${pathname}`)],
					]),
				);
			}
		}
	});
});
