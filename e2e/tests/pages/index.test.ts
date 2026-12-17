import { locales } from "#/app/config/i18n.config.ts";
import { expect, test } from "#/e2e/lib/test.ts";

test.describe("index page", () => {
	test("should have document title", async ({ createIndexPage }) => {
		for (const locale of locales) {
			const { i18n, indexPage } = await createIndexPage(locale);
			await indexPage.goto();

			await expect(indexPage.page).toHaveTitle(
				[i18n.t("IndexPage.meta.title"), i18n.t("DefaultLayout.meta.title")].join(" | "),
			);
		}
	});

	test("should not have any automatically detectable accessibility issues", async ({
		createAccessibilityScanner,
		createIndexPage,
	}) => {
		for (const locale of locales) {
			const { indexPage } = await createIndexPage(locale);
			await indexPage.goto();

			const { getViolations } = await createAccessibilityScanner();
			expect(await getViolations()).toStrictEqual([]);
		}
	});

	// oxlint-disable-next-line playwright/no-skipped-test
	test.describe.skip("should not have visible changes", { tag: "@visual" }, () => {
		test.use({ colorScheme: "light" });

		test("in light mode", async ({ createIndexPage }) => {
			for (const locale of locales) {
				const { indexPage } = await createIndexPage(locale);
				await indexPage.goto();

				await expect(indexPage.page).toHaveScreenshot();
			}
		});
	});

	// oxlint-disable-next-line playwright/no-skipped-test
	test.describe.skip("should not have visible changes", { tag: "@visual" }, () => {
		test.use({ colorScheme: "dark" });

		test("in dark mode", async ({ createIndexPage }) => {
			for (const locale of locales) {
				const { indexPage } = await createIndexPage(locale);
				await indexPage.goto();

				await expect(indexPage.page).toHaveScreenshot();
			}
		});
	});
});
