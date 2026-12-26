import { createUrl, isNonEmptyString } from "@acdh-oeaw/lib";
import type { Request } from "@playwright/test";

import { defaultLocale } from "#/app/config/i18n.config.ts";
import { expect, test } from "#/e2e/lib/test.ts";

/**
 * Matomo sends long requests as `POST`, with the parameters in the body instead of the query
 * string. Playwright does not expose the body of beacon requests in WebKit.
 */
function getTrackingParams(request: Request): URLSearchParams {
	const { searchParams } = new URL(request.url());
	return searchParams.size > 0 ? searchParams : new URLSearchParams(request.postData() ?? "");
}

test.describe("analytics service", () => {
	// oxlint-disable-next-line playwright/no-skipped-test
	test.skip(() => {
		return (
			!isNonEmptyString(process.env.NUXT_PUBLIC_APP_MATOMO_BASE_URL) ||
			!isNonEmptyString(process.env.NUXT_PUBLIC_APP_MATOMO_ID?.trim())
		);
	}, "Analytics service disabled.");

	test("should track page views", async ({ createIndexPage }) => {
		const trackingUrl = String(
			createUrl({
				baseUrl: process.env.NUXT_PUBLIC_APP_MATOMO_BASE_URL!,
				pathname: "/matomo.php",
			}),
		);
		const { indexPage, i18n } = await createIndexPage(defaultLocale);
		const { page } = indexPage;

		function waitForPageView() {
			return page.waitForResponse((response) => {
				return (
					response.url().split("?")[0] === trackingUrl &&
					getTrackingParams(response.request()).has("action_name")
				);
			});
		}

		const initialResponsePromise = waitForPageView();
		await indexPage.goto();
		const initialResponse = await initialResponsePromise;
		expect(initialResponse.status()).toBe(204);
		expect(getTrackingParams(initialResponse.request()).get("idsite")).toBe(
			process.env.NUXT_PUBLIC_APP_MATOMO_ID?.trim(),
		);

		const responsePromise = waitForPageView();
		await page.getByRole("link", { name: i18n.t("AppFooter.links.imprint") }).click();
		const response = await responsePromise;
		expect(response.status()).toBe(204);
	});
});
