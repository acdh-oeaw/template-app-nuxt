import { locales } from "#/app/config/i18n.config.ts";
import { bridgeCount } from "#/e2e/lib/search.ts";
import { expect, test } from "#/e2e/lib/test.ts";

/** The documents are indexed in `e2e/lib/search.ts`. */
test.describe("search page", () => {
	test("should find documents with the search form", async ({ createI18n, page }) => {
		for (const locale of locales) {
			const i18n = await createI18n(locale);
			await page.goto(`/${locale}`);
			await page.getByRole("link", { name: i18n.t("AppHeader.links.search") }).click();
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(i18n.t("SearchPage.title"));

			await page.getByRole("searchbox", { name: i18n.t("SearchPage.search-term") }).fill("vienna");
			await page.getByRole("button", { name: i18n.t("SearchPage.search") }).click();

			await expect(page).toHaveURL(new RegExp(`/${locale}/search\\?q=vienna$`));
			await expect(page.getByText(i18n.t("SearchPage.results", { count: 1 }, 1))).toBeVisible();
			await expect(page.getByRole("heading", { level: 2 })).toHaveText("Vienna");
			// oxlint-disable-next-line playwright/no-raw-locators
			await expect(page.locator("mark")).toHaveText("Vienna");
			/** Html in documents is shown as text. */
			await expect(page.getByText("The capital of <b>Austria</b>.")).toBeVisible();
		}
	});

	test("should page through results", async ({ createI18n, page }) => {
		const i18n = await createI18n("en");
		const hits = page.getByRole("main").getByRole("listitem");
		const next = page.getByRole("link", { name: i18n.t("SearchPage.next-page") });
		const previous = page.getByRole("link", { name: i18n.t("SearchPage.previous-page") });

		await page.goto("/en/search?q=bridge");
		await expect(hits).toHaveCount(20);
		await expect(previous).toBeHidden();

		await next.click();
		await expect(page).toHaveURL(/\?q=bridge&page=2$/);
		await expect(hits).toHaveCount(bridgeCount - 20);
		await expect(next).toBeHidden();

		await previous.click();
		await expect(page).toHaveURL(/\?q=bridge$/);
		await expect(hits).toHaveCount(20);
	});

	test("should say when nothing was found", async ({ createI18n, page }) => {
		const i18n = await createI18n("en");
		await page.goto("/en/search?q=zzzzzz");

		await expect(page.getByText(i18n.t("SearchPage.results", { count: 0 }, 0))).toBeVisible();
	});

	test("should show an error when the search fails", async ({ createI18n, page }) => {
		const i18n = await createI18n("en");
		await page.route("**/api/search?*", (route) => route.fulfill({ status: 502 }));
		await page.goto("/en/search");
		/**
		 * Only rendered after the page has hydrated. Before, the browser submits the form to the
		 * server.
		 */
		await expect(
			page.getByRole("radio", { name: i18n.t("ColorSchemeSwitcher.color-schemes.system") }),
		).toBeEnabled();
		await page.getByRole("searchbox").fill("vienna");
		await page.getByRole("button", { name: i18n.t("SearchPage.search") }).click();

		await expect(page.getByText(i18n.t("SearchPage.error"))).toBeVisible();
	});

	test("should only disallow indexing of results", async ({ page }) => {
		// oxlint-disable-next-line playwright/no-raw-locators
		const robots = page.locator('meta[name="robots"]');

		await page.goto("/en/search");
		await expect(robots).toHaveCount(0);

		await page.goto("/en/search?q=vienna");
		await expect(robots).toHaveAttribute("content", "noindex");
	});

	test("should reject invalid search params", async ({ request }) => {
		for (const search of ["page=0", "page=a", `q=${"a".repeat(201)}`]) {
			const response = await request.get(`/api/search?${search}`);

			expect(response.status()).toBe(400);
		}
	});
});
