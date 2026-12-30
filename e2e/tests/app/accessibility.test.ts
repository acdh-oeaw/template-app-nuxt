import { locales } from "#/app/config/i18n.config.ts";
import { pages } from "#/e2e/lib/pages.ts";
import { expect, test } from "#/e2e/lib/test.ts";

const paths = Object.values(pages).map(({ pathname, search = "" }) => pathname + search);

for (const colorScheme of ["light", "dark"] as const) {
	test.describe(`accessibility in ${colorScheme} mode`, () => {
		test.use({ colorScheme });

		for (const locale of locales) {
			for (const pathname of [...paths, "/unknown"].map((path) => `/${locale}${path}`)) {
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
			/** Only rendered after the page has hydrated. */
			await expect(
				page.getByRole("radio", { name: i18n.t("ColorSchemeSwitcher.color-schemes.system") }),
			).toBeEnabled();
			await page.getByRole("link", { name: i18n.t("AppFooter.links.imprint") }).click();
			await expect(page.getByRole("heading", { name: i18n.t("ErrorPage.title") })).toBeVisible();

			const { getViolations } = await createAccessibilityScanner();
			expect(await getViolations()).toStrictEqual([]);
		});
	});
}
