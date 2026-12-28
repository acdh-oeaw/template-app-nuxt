import { locales } from "#/app/config/i18n.config.ts";
import { expect, test } from "#/e2e/lib/test.ts";

for (const colorScheme of ["light", "dark"] as const) {
	test.describe(`accessibility in ${colorScheme} mode`, () => {
		test.use({ colorScheme });

		for (const locale of locales) {
			for (const pathname of [`/${locale}`, `/${locale}/imprint`, `/${locale}/unknown`]) {
				test(`${pathname} should not have detectable issues`, async ({
					createAccessibilityScanner,
					page,
				}) => {
					await page.goto(pathname);
					await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

					const { getViolations } = await createAccessibilityScanner();
					expect(await getViolations()).toStrictEqual([]);
				});
			}
		}

		test("error page should not have detectable issues", async ({
			createAccessibilityScanner,
			createIndexPage,
		}) => {
			const { indexPage, i18n } = await createIndexPage("en");
			const { page } = indexPage;

			await page.route("**/api/imprint/*", (route) => route.fulfill({ status: 503 }));
			await indexPage.goto();
			/** Only rendered on the client, so the page has hydrated. */
			await expect(
				page.getByRole("combobox", { name: i18n.t("ColorSchemeToggle.change-color-scheme") }),
			).toBeVisible();
			await page.getByRole("link", { name: i18n.t("AppFooter.links.imprint") }).click();
			await expect(page.getByRole("heading", { name: i18n.t("ErrorPage.title") })).toBeVisible();

			const { getViolations } = await createAccessibilityScanner();
			expect(await getViolations()).toStrictEqual([]);
		});
	});
}
