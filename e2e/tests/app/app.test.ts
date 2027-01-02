import { assert, createUrl } from "@acdh-oeaw/lib";

import { defaultLocale, locales } from "#/app/config/i18n.config.ts";
import { socialMediaLinks } from "#/app/config/social-media.config.ts";
import { pages } from "#/e2e/lib/pages.ts";
import { expect, test } from "#/e2e/lib/test.ts";

assert(
	process.env.NUXT_PUBLIC_APP_BASE_URL,
	"Missing NUXT_PUBLIC_APP_BASE_URL environment variable.",
);

const baseUrl = process.env.NUXT_PUBLIC_APP_BASE_URL;
const botsEnabled = process.env.NUXT_PUBLIC_APP_BOTS === "enabled";
const robotsLines = ["User-Agent: *", "Allow: /", `Host: ${baseUrl}`];

if (botsEnabled) {
	robotsLines.push(`Sitemap: ${String(createUrl({ baseUrl, pathname: "sitemap.xml" }))}`);
}

test.describe("app", () => {
	test("should allow all crawlers in robots.txt", async ({ request }) => {
		const response = await request.get("/robots.txt");

		expect(await response.text()).toBe(robotsLines.join("\n"));
	});

	if (!botsEnabled) {
		test("should set x-robots-tag header which disallows indexing", async ({ request }) => {
			for (const pathname of ["/", "/de", "/favicon.ico", "/unknown"]) {
				const response = await request.get(pathname);

				expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
			}
		});
	}

	test("should set security headers", async ({ request }) => {
		for (const pathname of ["/en", "/en/unknown", "/favicon.ico", "/api/health/live"]) {
			const response = await request.get(pathname);
			const headers = response.headers();

			expect(headers["content-security-policy"]).toContain("frame-ancestors 'self'");
			expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
			expect(headers["x-content-type-options"]).toBe("nosniff");
			expect(headers).not.toHaveProperty("x-powered-by");
		}
	});

	test("should serve a sitemap.xml", async ({ request }) => {
		const response = await request.get("/sitemap.xml");
		const body = await response.body();

		expect(response.ok()).toBe(true);
		const actual = Array.from(body.toString().matchAll(/<loc>([^<]+)<\/loc>/g), ([, url]) => url);
		const expected = locales.flatMap((locale) =>
			Object.values(pages).map(({ pathname }) =>
				String(createUrl({ baseUrl, pathname: `/${locale}${pathname}` })),
			),
		);
		expect(actual).toStrictEqual(expected.toSorted((a, b) => a.localeCompare(b)));
	});

	test("should serve a webmanifest", async ({ createI18n, request }) => {
		const response = await request.get("/manifest.webmanifest");
		const body = await response.body();

		const i18n = await createI18n(defaultLocale);

		expect(body.toString()).toStrictEqual(
			JSON.stringify({
				name: i18n.t("Manifest.name"),
				short_name: i18n.t("Manifest.short-name"),
				description: i18n.t("Manifest.description"),
				start_url: "/",
				display: "standalone",
				background_color: "#fff",
				theme_color: "#fff",
				icons: [
					{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
					{ src: "/icon-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
					{ src: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
					{ src: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
				],
			}),
		);
	});

	test("should serve a favicon.ico", async ({ request }) => {
		const response = await request.get("/favicon.ico");
		const status = response.status();

		expect(status).toBe(200);
	});

	test("should serve an svg favicon", async ({ request }) => {
		const response = await request.get("/icon.svg");
		const status = response.status();

		expect(status).toBe(200);
	});

	test("should serve an apple favicon", async ({ request }) => {
		const response = await request.get("/apple-icon.png");
		const status = response.status();

		expect(status).toBe(200);
	});

	test.describe("should set color mode according to system preference", () => {
		test.use({ colorScheme: "no-preference" });

		test("with no preference", async ({ createIndexPage }) => {
			const { indexPage } = await createIndexPage(defaultLocale);
			await indexPage.goto();
			// oxlint-disable-next-line playwright/no-raw-locators
			await expect(indexPage.page.locator("html")).toHaveAttribute("data-color-scheme", "light");
		});
	});

	test.describe("should set color mode according to system preference", () => {
		test.use({ colorScheme: "light" });

		test("in light mode", async ({ createIndexPage }) => {
			const { indexPage } = await createIndexPage(defaultLocale);
			await indexPage.goto();
			// oxlint-disable-next-line playwright/no-raw-locators
			await expect(indexPage.page.locator("html")).toHaveAttribute("data-color-scheme", "light");
		});
	});

	test.describe("should set color mode according to system preference", () => {
		test.use({ colorScheme: "dark" });

		test("in dark mode", async ({ createIndexPage }) => {
			const { indexPage } = await createIndexPage(defaultLocale);
			await indexPage.goto();
			// oxlint-disable-next-line playwright/no-raw-locators
			await expect(indexPage.page.locator("html")).toHaveAttribute("data-color-scheme", "dark");
		});
	});

	test.describe("should support switching color scheme", () => {
		test.use({ colorScheme: "light" });

		test("and keep it when reloading", async ({ createIndexPage }) => {
			const { indexPage, i18n } = await createIndexPage(defaultLocale);
			const { page } = indexPage;
			await indexPage.goto();

			// oxlint-disable-next-line playwright/no-raw-locators
			const html = page.locator("html");
			const switcher = page.getByRole("radiogroup", { name: i18n.t("ColorSchemeSwitcher.label") });
			const system = switcher.getByRole("radio", {
				name: i18n.t("ColorSchemeSwitcher.color-schemes.system"),
			});
			const dark = switcher.getByRole("radio", {
				name: i18n.t("ColorSchemeSwitcher.color-schemes.dark"),
			});

			await expect(system).toBeChecked();

			await dark.press("Space");
			await expect(dark).toBeChecked();
			await expect(html).toHaveAttribute("data-color-scheme", "dark");

			await page.reload();
			await expect(dark).toBeChecked();
			await expect(html).toHaveAttribute("data-color-scheme", "dark");
		});
	});

	test("should skip to main content with skip-link", async ({ createIndexPage }) => {
		const { indexPage } = await createIndexPage(defaultLocale);
		await indexPage.goto();

		await indexPage.page.keyboard.press("Tab");
		await expect(indexPage.skipLink).toBeFocused();
		/** It links to a part of the page, so screen readers should not announce it as the current page. */
		await expect(indexPage.skipLink).not.toHaveAttribute("aria-current", "page");

		await indexPage.skipLink.click();
		await expect(indexPage.mainContent).toBeFocused();
	});

	test("should set `lang` attribute on `html` element", async ({ createIndexPage }) => {
		for (const locale of locales) {
			const { indexPage } = await createIndexPage(locale);
			await indexPage.goto();
			// oxlint-disable-next-line playwright/no-raw-locators
			await expect(indexPage.page.locator("html")).toHaveAttribute("lang", locale);
		}
	});

	test("should add aria-current attribute to nav links", async ({ createIndexPage }) => {
		const { indexPage, i18n } = await createIndexPage(defaultLocale);
		await indexPage.goto();

		const homeLink = indexPage.page
			.getByRole("navigation")
			.getByRole("link", {
				name: i18n.t("AppHeader.links.home"),
			})
			.first();
		const imprintLink = indexPage.page.getByRole("navigation").getByRole("link", {
			name: i18n.t("AppFooter.links.imprint"),
		});

		await expect(homeLink).toHaveAttribute("aria-current", "page");
		await expect(imprintLink).not.toHaveAttribute("aria-current", "page");

		await imprintLink.click();

		await expect(homeLink).not.toHaveAttribute("aria-current", "page");
		await expect(imprintLink).toHaveAttribute("aria-current", "page");
	});

	test("should link to social media profiles in footer", async ({ createIndexPage }) => {
		const { indexPage, i18n } = await createIndexPage(defaultLocale);
		await indexPage.goto();

		const profiles = [
			{ name: i18n.t("DefaultLayout.meta.title"), links: socialMediaLinks.project },
			{ name: i18n.t("DefaultLayout.meta.publisher"), links: socialMediaLinks.publisher },
		];

		for (const { links, name } of profiles) {
			const list = indexPage.page
				.getByRole("contentinfo")
				.getByRole("list", { name: i18n.t("SocialMediaLinks.label", { name }), exact: true });
			await expect(list.getByRole("link")).toHaveCount(links.length);

			for (const { href, kind } of links) {
				await expect(
					list.getByRole("link", { name: i18n.t(`SocialMediaLinks.links.${kind}`) }),
				).toHaveAttribute("href", href.startsWith("/") ? `/${defaultLocale}${href}` : href);
			}
		}
	});
});
