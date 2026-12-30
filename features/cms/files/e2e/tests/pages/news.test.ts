import { locales } from "#/app/config/i18n.config.ts";
import { expect, test } from "#/e2e/lib/test.ts";

/** The content is in `e2e/content`. */
const titles = { de: "Willkommen", en: "Welcome" };

test.describe("news", () => {
	test("should link from the footer to the list, and to an entry", async ({ createI18n, page }) => {
		for (const locale of locales) {
			const i18n = await createI18n(locale);
			await page.goto(`/${locale}`);
			await page.getByRole("link", { name: i18n.t("AppFooter.links.news") }).click();
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(i18n.t("NewsPage.title"));

			await page.getByRole("link", { name: titles[locale] }).click();
			await expect(page).toHaveURL(`/${locale}/news/welcome`);
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(titles[locale]);
			await expect(page).toHaveTitle(new RegExp(`^${titles[locale]} \\|`));
		}
	});

	test("should respond with 404 for unknown entries and locales", async ({ request }) => {
		for (const pathname of ["/en/news/unknown", "/api/content/fr/news"]) {
			const response = await request.get(pathname);
			expect(response.status()).toBe(404);
		}
	});
});

test.describe("cms", () => {
	test("should only show drafts to editors", async ({ browser, page }, testInfo) => {
		/** Browsers run at the same time, with the same content. */
		const id = `draft-${testInfo.project.name}-${String(Date.now())}`;

		await page.goto("/admin/collections/news/new");
		await expect(page).toHaveURL(/\/admin\/login/);
		await page.getByRole("main").getByText("GitHub").click();
		await expect(page).toHaveURL("/admin/collections/news/new");

		await page.getByRole("textbox", { name: "Title" }).fill(id);
		await page.getByRole("textbox", { name: "Summary" }).fill("Not published yet.");
		await page.getByRole("spinbutton", { name: "day" }).click();
		await page.keyboard.type("01122026");
		await page.getByRole("button", { name: "Save draft" }).click();
		await expect(page).toHaveURL(new RegExp(`/admin/collections/news/entries/${id}`));

		await page.goto(`/en/news/${id}?preview`);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(id);

		const visitor = await browser.newContext();
		const response = await visitor.request.get(`/en/news/${id}`);
		expect(response.status()).toBe(404);
		const preview = await visitor.request.get(`/en/news/${id}?preview`);
		expect(preview.url()).toContain("/admin/login");
		await visitor.close();
	});
});
