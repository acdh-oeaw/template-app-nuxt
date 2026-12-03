import { assert, createUrl } from "@acdh-oeaw/lib";

import { defaultLocale, locales } from "@/config/i18n.config";
import { expect, test } from "~/e2e/lib/test";

assert(
	process.env.NUXT_PUBLIC_APP_BASE_URL,
	"Missing NUXT_PUBLIC_APP_BASE_URL environment variable.",
);

const baseUrl = process.env.NUXT_PUBLIC_APP_BASE_URL;

test.describe("app", () => {
	if (process.env.NUXT_PUBLIC_APP_BOTS !== "enabled") {
		test("should serve a robots.txt which disallows search engine bots", async ({ request }) => {
			const response = await request.get("/robots.txt");
			const body = await response.body();

			expect(body.toString()).toStrictEqual(
				[
					"User-Agent: Googlebot",
					"User-Agent: Bingbot",
					"User-Agent: Applebot",
					"User-Agent: DuckDuckBot",
					"User-Agent: YandexBot",
					"Allow: /",
					"",
					"User-Agent: *",
					"Disallow: /",
					"",
					`Host: ${baseUrl}`,
				].join("\n"),
			);
		});

		test("should set x-robots-tag header which disallows indexing", async ({ request }) => {
			for (const pathname of ["/", "/de", "/favicon.ico", "/unknown"]) {
				const response = await request.get(pathname);

				expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
			}
		});
	} else {
		test("should serve a robots.txt", async ({ request }) => {
			const response = await request.get("/robots.txt");
			const body = await response.body();

			expect(body.toString()).toStrictEqual(
				[
					"User-Agent: *",
					"Allow: /",
					`Host: ${baseUrl}`,
					`Sitemap: ${String(createUrl({ baseUrl, pathname: "sitemap.xml" }))}`,
				].join("\n"),
			);
		});
	}

	test("should serve a sitemap.xml", async ({ request }) => {
		const response = await request.get("/sitemap.xml");
		const body = await response.body();

		// TODO: use toMatchSnapshot
		expect(body.toString()).toContain(
			[
				'<?xml version="1.0" encoding="UTF-8"?>',
				'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
			].join("\n"),
		);

		for (const locale of locales) {
			for (const url of ["", "/imprint"]) {
				const loc = String(
					createUrl({
						baseUrl,
						pathname: ["/", locale, url].join(""),
					}),
				);

				expect(body.toString()).toContain(`<loc>${loc}</loc>`);
			}
		}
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
			await expect(indexPage.page.locator("html")).toHaveAttribute("data-ui-color-scheme", "light");
		});
	});

	test.describe("should set color mode according to system preference", () => {
		test.use({ colorScheme: "light" });

		test("in light mode", async ({ createIndexPage }) => {
			const { indexPage } = await createIndexPage(defaultLocale);
			await indexPage.goto();
			// oxlint-disable-next-line playwright/no-raw-locators
			await expect(indexPage.page.locator("html")).toHaveAttribute("data-ui-color-scheme", "light");
		});
	});

	test.describe("should set color mode according to system preference", () => {
		test.use({ colorScheme: "dark" });

		test("in dark mode", async ({ createIndexPage }) => {
			const { indexPage } = await createIndexPage(defaultLocale);
			await indexPage.goto();
			// oxlint-disable-next-line playwright/no-raw-locators
			await expect(indexPage.page.locator("html")).toHaveAttribute("data-ui-color-scheme", "dark");
		});
	});

	test("should skip to main content with skip-link", async ({ createIndexPage }) => {
		const { indexPage } = await createIndexPage(defaultLocale);
		await indexPage.goto();

		await indexPage.page.keyboard.press("Tab");
		await expect(indexPage.skipLink).toBeFocused();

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
});
