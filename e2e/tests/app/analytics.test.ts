import { createUrl, isNonEmptyString } from "@acdh-oeaw/lib";

import { defaultLocale } from "#/app/config/i18n.config.ts";
import { expect, test } from "#/e2e/lib/test.ts";

test.describe("analytics service", () => {
	// oxlint-disable-next-line playwright/no-skipped-test
	test.skip(() => {
		return (
			!isNonEmptyString(process.env.NUXT_PUBLIC_APP_MATOMO_BASE_URL) ||
			!isNonEmptyString(process.env.NUXT_PUBLIC_APP_MATOMO_ID?.trim())
		);
	}, "Analytics service disabled.");

	test("should track page views", async ({ createIndexPage }) => {
		const baseUrl = String(
			createUrl({
				baseUrl: process.env.NUXT_PUBLIC_APP_MATOMO_BASE_URL!,
				pathname: "/matomo.php?**",
			}),
		);
		const { indexPage, i18n } = await createIndexPage(defaultLocale);
		const { page } = indexPage;

		const initialResponsePromise = page.waitForResponse(baseUrl);
		await indexPage.goto();
		const initialResponse = await initialResponsePromise;
		expect(initialResponse.status()).toBe(204);
		expect(new URL(initialResponse.url()).searchParams.get("idsite")).toBe(
			process.env.NUXT_PUBLIC_APP_MATOMO_ID?.trim(),
		);

		const responsePromise = page.waitForResponse(baseUrl);
		await page.getByRole("link", { name: i18n.t("AppFooter.links.imprint") }).click();
		const response = await responsePromise;
		expect(response.status()).toBe(204);
	});
});
