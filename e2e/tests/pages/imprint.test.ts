import { locales } from "#/app/config/i18n.config.ts";
import { expect, test } from "#/e2e/lib/test.ts";

test.describe("imprint page", () => {
	const imprintUrl = "**/api/imprint/*";

	for (const { status, title } of [
		{ status: 404, title: "NotFoundPage.title" },
		{ status: 503, title: "ErrorPage.title" },
	] as const) {
		test(`should show an error when the imprint service returns ${String(status)}`, async ({
			createIndexPage,
		}) => {
			const { indexPage, i18n } = await createIndexPage("en");
			const { page } = indexPage;

			await page.route(imprintUrl, (route) =>
				route.fulfill({ status, body: "Upstream service error" }),
			);
			await indexPage.goto();
			await expect(
				page.getByRole("radio", { name: i18n.t("ColorSchemeSwitcher.color-schemes.system") }),
			).toBeEnabled();
			await page.getByRole("link", { name: i18n.t("AppFooter.links.imprint") }).click();

			await expect(page.getByRole("heading", { name: i18n.t(title) })).toBeVisible();
		});
	}

	test("should show an error when the imprint service cannot be reached", async ({
		createIndexPage,
	}) => {
		const { indexPage, i18n } = await createIndexPage("en");
		const { page } = indexPage;

		await page.route(imprintUrl, (route) => route.abort("connectionrefused"));
		await indexPage.goto();
		await expect(
			page.getByRole("radio", { name: i18n.t("ColorSchemeSwitcher.color-schemes.system") }),
		).toBeEnabled();
		await page.getByRole("link", { name: i18n.t("AppFooter.links.imprint") }).click();

		await expect(page.getByRole("heading", { name: i18n.t("ErrorPage.title") })).toBeVisible();
		await expect(page.getByRole("main")).toContainText("502");
	});

	test("should load the imprint again when retrying after an error", async ({
		createIndexPage,
	}) => {
		const { indexPage, i18n } = await createIndexPage("en");
		const { page } = indexPage;

		/** Only fails when navigating in the browser, because the server does not use the route. */
		await page.route(imprintUrl, (route) => route.fulfill({ status: 503 }));
		await indexPage.goto();
		await expect(
			page.getByRole("radio", { name: i18n.t("ColorSchemeSwitcher.color-schemes.system") }),
		).toBeEnabled();
		await page.getByRole("link", { name: i18n.t("AppFooter.links.imprint") }).click();
		await page.getByRole("button", { name: i18n.t("ErrorPage.try-again") }).click();

		await expect(page.getByRole("main")).toContainText("Legal disclosure");
		await expect(page).toHaveURL("/en/imprint");
	});

	test("should show an error when loading the imprint after switching locale fails", async ({
		createIndexPage,
		createI18n,
	}) => {
		const { indexPage, i18n } = await createIndexPage("en");
		const { page } = indexPage;

		await page.route(imprintUrl, (route) =>
			route.fulfill({ status: 200, body: "<p>Legal disclosure</p>" }),
		);
		await indexPage.goto();
		await expect(
			page.getByRole("radio", { name: i18n.t("ColorSchemeSwitcher.color-schemes.system") }),
		).toBeEnabled();
		await page.getByRole("link", { name: i18n.t("AppFooter.links.imprint") }).click();
		await expect(page.getByRole("main")).toContainText("Legal disclosure");

		await page.route(imprintUrl, (route) =>
			route.fulfill({ status: 503, body: "Upstream service error" }),
		);
		await page.getByRole("link", { name: "DE Deutsch" }).click();

		const i18nDe = await createI18n("de");
		await expect(page.getByRole("heading", { name: i18nDe.t("ErrorPage.title") })).toBeVisible();
	});

	test("should have document title", async ({ createImprintPage }) => {
		for (const locale of locales) {
			const { i18n, imprintPage } = await createImprintPage(locale);
			await imprintPage.goto();

			await expect(imprintPage.page).toHaveTitle(
				[i18n.t("ImprintPage.meta.title"), i18n.t("DefaultLayout.meta.title")].join(" | "),
			);
		}
	});

	test("should have imprint text", async ({ createImprintPage }) => {
		const imprints = {
			de: "Offenlegung",
			en: "Legal disclosure",
		};

		for (const locale of locales) {
			const { imprintPage } = await createImprintPage(locale);
			await imprintPage.goto();

			await expect(imprintPage.page.getByRole("main")).toContainText(imprints[locale]);
		}
	});

	test.describe("should not have visible changes", { tag: "@visual" }, () => {
		test.use({ colorScheme: "light" });

		test("in light mode", async ({ createImprintPage }) => {
			for (const locale of locales) {
				const { imprintPage } = await createImprintPage(locale);
				await imprintPage.goto();

				await expect(imprintPage.page).toHaveScreenshot();
			}
		});
	});

	test.describe("should not have visible changes", { tag: "@visual" }, () => {
		test.use({ colorScheme: "dark" });

		test("in dark mode", async ({ createImprintPage }) => {
			for (const locale of locales) {
				const { imprintPage } = await createImprintPage(locale);
				await imprintPage.goto();

				await expect(imprintPage.page).toHaveScreenshot();
			}
		});
	});
});
