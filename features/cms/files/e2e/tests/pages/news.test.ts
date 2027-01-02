import type { Page } from "@playwright/test";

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

test.describe("rss feed", () => {
	test("should have the news in each language", async ({ createI18n, page, request }) => {
		for (const locale of locales) {
			const i18n = await createI18n(locale);
			const pathname = `/${locale}/rss.xml`;

			await page.goto(`/${locale}`);
			// oxlint-disable-next-line playwright/no-raw-locators
			await expect(page.locator('link[type="application/rss+xml"]')).toHaveAttribute(
				"href",
				pathname,
			);
			await expect(
				page.getByRole("link", { name: i18n.t("SocialMediaLinks.links.rss") }),
			).toHaveAttribute("href", pathname);

			const response = await request.get(pathname);
			expect(response.status()).toBe(200);
			expect(response.headers()["content-type"]).toContain("application/rss+xml");

			/** The browser only parses it without errors when it is valid xml. */
			const feed = await page.evaluate(
				(xml) => {
					const document = new DOMParser().parseFromString(xml, "application/xml");
					const item = [...document.querySelectorAll("item")].at(-1);

					return {
						language: document.querySelector("language")?.textContent,
						link: item?.querySelector("link")?.textContent,
						publicationDate: item?.querySelector("pubDate")?.textContent,
						title: item?.querySelector("title")?.textContent,
					};
				},
				await response.text(),
			);

			expect(feed).toStrictEqual({
				language: locale,
				link: `${process.env.NUXT_PUBLIC_APP_BASE_URL!}/${locale}/news/welcome`,
				publicationDate: "Tue, 01 Dec 2026 00:00:00 GMT",
				title: titles[locale],
			});
		}
	});

	test("should respond with 404 for unknown locales", async ({ request }) => {
		const response = await request.get("/fr/rss.xml");
		expect(response.status()).toBe(404);
	});
});

/**
 * Leaving a page while it loads scripts can abort them. Nuxt then reloads the page, which cancels
 * the navigation.
 */
async function waitForHydration(page: Page) {
	await page.waitForFunction(() => window.useNuxtApp?.().isHydrating === false);
}

test.describe("cms", () => {
	test("should only show drafts to editors", async ({ browser, page }, testInfo) => {
		/** Browsers run at the same time, with the same content. */
		const id = `draft-${testInfo.project.name}-${String(Date.now())}`;

		await page.goto("/admin/collections/news/new");
		await expect(page).toHaveURL(/\/admin\/login/);
		await waitForHydration(page);
		await page.getByRole("main").getByText("GitHub").click();
		await expect(page).toHaveURL("/admin/collections/news/new");

		await page.getByRole("textbox", { name: "Title" }).fill(id);
		await page.getByRole("textbox", { name: "Summary" }).fill("Not published yet.");
		await page.getByRole("spinbutton", { name: "day" }).click();
		await page.keyboard.type("01122026");
		await page.getByRole("button", { name: "Save draft" }).click();
		await expect(page).toHaveURL(new RegExp(`/admin/collections/news/entries/${id}`));
		await waitForHydration(page);

		await page.goto(`/en/news/${id}?preview`);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(id);

		const visitor = await browser.newContext();
		const response = await visitor.request.get(`/en/news/${id}`);
		expect(response.status()).toBe(404);
		const feed = await page.request.get("/en/rss.xml?preview");
		expect(await feed.text()).not.toContain(id);
		const preview = await visitor.request.get(`/en/news/${id}?preview`);
		expect(preview.url()).toContain("/admin/login");
		await visitor.close();
	});
});
