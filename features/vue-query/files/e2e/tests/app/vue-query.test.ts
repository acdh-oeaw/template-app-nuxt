import type { APIResponse, Response } from "@playwright/test";

import { expect, test } from "#/e2e/lib/test.ts";

async function getServerValue(response: APIResponse | Response | null) {
	const html = (await response?.text()) ?? "";

	return /<output[^>]*>(?<value>[^<]+)<\/output>/.exec(html)?.groups?.value;
}

/** The page is in `e2e/lib/vue-query-page.ts`. */
test.describe("vue query", () => {
	test("should keep data from the server in the browser", async ({ createI18n, page }) => {
		const i18n = await createI18n("en");
		const value = await getServerValue(await page.goto("/en/vue-query/cached"));
		const output = page.getByRole("main").getByRole("status");

		expect(value).toBeDefined();
		/** Only rendered after the page has hydrated. */
		await expect(
			page.getByRole("radio", { name: i18n.t("ColorSchemeSwitcher.color-schemes.system") }),
		).toBeEnabled();
		await expect(output).toHaveText(value!);
		/** Dates are still dates. */
		await expect(page.getByText("1970-01-01T00:00:00.000Z")).toBeVisible();

		await page.getByRole("button", { name: "Refresh" }).click();
		await expect(output).not.toHaveText(value!);
	});

	test("should not share data between requests", async ({ request }) => {
		const first = await getServerValue(await request.get("/en/vue-query/shared"));
		const second = await getServerValue(await request.get("/en/vue-query/shared"));

		expect(first).toBeDefined();
		expect(second).toBeDefined();
		expect(first).not.toBe(second);
	});

	test("should repeat requests in the browser which failed on the server", async ({ page }) => {
		const response = await page.goto("/en/vue-query/server-error");

		expect(await getServerValue(response)).toBeUndefined();
		await expect(page.getByRole("main").getByRole("status")).toHaveText(/^[\da-f-]{36}$/);
		await expect(page.getByRole("alert")).toBeHidden();
	});
});
