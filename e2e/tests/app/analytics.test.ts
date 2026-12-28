import type { Page } from "@playwright/test";

import { defaultLocale } from "#/app/config/i18n.config.ts";
import { expect, test } from "#/e2e/lib/test.ts";

type Command = [name: string, ...args: Array<unknown>];

/** Commands stay in `window._paq`, because the stand-in Matomo server serves an empty `matomo.js`. */
function getCommands(page: Page): Promise<Array<Command>> {
	return page.evaluate(() => (window as { _paq?: Array<Command> })._paq ?? []);
}

async function getPageViews(page: Page): Promise<Array<{ title: unknown; url: unknown }>> {
	const pageViews: Array<{ title: unknown; url: unknown }> = [];
	let title: unknown;
	let url: unknown;

	for (const [name, value] of await getCommands(page)) {
		if (name === "setDocumentTitle") {
			title = value;
		} else if (name === "setCustomUrl") {
			url = value;
		} else if (name === "trackPageView") {
			pageViews.push({ title, url });
		}
	}

	return pageViews;
}

test.describe("analytics service", () => {
	test("should load the tracker without cookies", async ({ createIndexPage }) => {
		const { indexPage } = await createIndexPage(defaultLocale);
		const { page } = indexPage;
		const baseUrl = process.env.NUXT_PUBLIC_APP_MATOMO_BASE_URL!;

		const responsePromise = page.waitForResponse(`${baseUrl}/matomo.js`);
		await indexPage.goto();
		expect((await responsePromise).status()).toBe(200);

		const commands = await getCommands(page);
		expect(commands).toContainEqual(["disableCookies"]);
		expect(commands).toContainEqual(["setTrackerUrl", `${baseUrl}/matomo.php`]);
		expect(commands).toContainEqual(["setSiteId", process.env.NUXT_PUBLIC_APP_MATOMO_ID]);
	});

	test("should track page views", async ({ createIndexPage }) => {
		const { indexPage, i18n } = await createIndexPage(defaultLocale);
		const { page } = indexPage;

		const indexPageView = {
			title: [i18n.t("IndexPage.meta.title"), i18n.t("DefaultLayout.meta.title")].join(" | "),
			url: `/${defaultLocale}`,
		};
		const imprintPageView = {
			title: [i18n.t("ImprintPage.meta.title"), i18n.t("DefaultLayout.meta.title")].join(" | "),
			url: `/${defaultLocale}/imprint`,
		};

		await indexPage.goto();
		await expect.poll(() => getPageViews(page)).toStrictEqual([indexPageView]);

		await page.getByRole("link", { name: i18n.t("AppFooter.links.imprint") }).click();
		await expect.poll(() => getPageViews(page)).toStrictEqual([indexPageView, imprintPageView]);
	});
});
