import { randomUUID } from "node:crypto";

import type { Page } from "@playwright/test";

import { locales } from "#/app/config/i18n.config.ts";
import { standInPort } from "#/e2e/lib/environment.ts";
import type { I18n } from "#/e2e/lib/fixtures/i18n.ts";
import { expect, test } from "#/e2e/lib/test.ts";

interface Values {
	name: string;
	email: string;
	message: string;
}

async function getMails(token: string): Promise<Array<string>> {
	const response = await fetch(`http://localhost:${String(standInPort)}/mails`);
	const mails = (await response.json()) as Array<string>;

	return mails.filter((mail) => mail.includes(token));
}

function getField(page: Page, i18n: I18n, name: keyof Values) {
	return page.getByRole("textbox", { name: i18n.t(`ContactPage.${name}`), exact: true });
}

async function submit(page: Page, i18n: I18n, values: Values) {
	await getField(page, i18n, "name").fill(values.name);
	await getField(page, i18n, "email").fill(values.email);
	await getField(page, i18n, "message").fill(values.message);
	await page.getByRole("button", { name: i18n.t("ContactPage.send") }).click();
}

async function waitForHydration(page: Page, i18n: I18n) {
	/** Only rendered after the page has hydrated. */
	await expect(
		page.getByRole("radio", { name: i18n.t("ColorSchemeSwitcher.color-schemes.system") }),
	).toBeEnabled();
}

test.describe("contact page", () => {
	test.beforeEach(async ({ context }) => {
		/** The api route limits messages per address, and tests run in parallel from the same one. */
		const network = randomUUID().slice(0, 4);
		await context.setExtraHTTPHeaders({ "x-forwarded-for": `2001:db8:${network}::1` });
	});

	test("should send messages", async ({ createI18n, page }) => {
		for (const locale of locales) {
			const i18n = await createI18n(locale);
			const token = randomUUID();
			await page.goto(`/${locale}`);
			await waitForHydration(page, i18n);
			await page.getByRole("link", { name: i18n.t("AppFooter.links.contact") }).click();
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(i18n.t("ContactPage.title"));

			await submit(page, i18n, { name: "Ada", email: "ada@example.com", message: token });

			await expect(page.getByText(i18n.t("ContactPage.status.sent"))).toBeVisible();
			await expect(page).toHaveURL(new RegExp(`/${locale}/contact$`));
			await expect(getField(page, i18n, "message")).toHaveValue("");

			const mails = await getMails(token);
			expect(mails).toHaveLength(1);
			expect(mails[0]).toMatch(/^From: noreply@example\.com\r$/m);
			expect(mails[0]).toMatch(/^To: contact@example\.com\r$/m);
			expect(mails[0]).toMatch(/^Reply-To: Ada <ada@example\.com>\r$/m);
		}
	});

	test("should show errors at the fields", async ({
		createAccessibilityScanner,
		createI18n,
		page,
	}) => {
		const i18n = await createI18n("en");
		await page.goto("/en/contact");
		await waitForHydration(page, i18n);
		/** The browser allows these, but the api route does not. */
		await submit(page, i18n, { name: " ", email: "ada@example", message: "Hello!" });

		await expect(page.getByText(i18n.t("ContactPage.status.invalid"))).toBeVisible();
		const name = getField(page, i18n, "name");
		await expect(name).toBeFocused();
		await expect(name).toHaveAccessibleDescription(i18n.t("ContactPage.errors.name"));
		await expect(getField(page, i18n, "email")).toHaveAccessibleDescription(
			i18n.t("ContactPage.errors.email"),
		);
		await expect(getField(page, i18n, "message")).toHaveAccessibleDescription("");
		await expect(getField(page, i18n, "message")).toHaveValue("Hello!");

		const { getViolations } = await createAccessibilityScanner();
		expect(await getViolations()).toStrictEqual([]);
	});

	test("should limit messages, and not send those of bots", async ({ createI18n, page }) => {
		const i18n = await createI18n("en");
		const token = randomUUID();
		const values = { name: "Ada", email: "ada@example.com", message: token };
		await page.goto("/en/contact");

		const bot = await page.request.post("/api/contact", {
			data: { ...values, website: "https://example.com" },
		});
		expect(bot.status()).toBe(200);
		expect(await getMails(token)).toHaveLength(0);

		for (let count = 0; count < 5; count += 1) {
			const response = await page.request.post("/api/contact", { data: values });
			expect(response.status()).toBe(200);
		}

		await waitForHydration(page, i18n);
		await submit(page, i18n, values);
		await expect(page.getByText(i18n.t("ContactPage.status.limited"))).toBeVisible();
		expect(await getMails(token)).toHaveLength(5);
	});

	test("should not send messages when the address of the client is missing", async ({
		request,
	}) => {
		const token = randomUUID();
		/** Does not use the headers of the browser context. */
		const response = await request.post("/api/contact", {
			data: { name: "Ada", email: "ada@example.com", message: token },
		});

		expect(response.status()).toBe(502);
		expect(await getMails(token)).toHaveLength(0);
	});

	test.describe("without javascript", () => {
		test.use({ javaScriptEnabled: false });

		test("should send messages", async ({ createI18n, page }) => {
			const i18n = await createI18n("de");
			const token = randomUUID();
			await page.goto("/de/contact");
			await submit(page, i18n, { name: "Ada", email: "ada@example.com", message: token });

			await expect(page).toHaveURL(/\/de\/contact\?status=sent$/);
			await expect(page.getByText(i18n.t("ContactPage.status.sent"))).toBeVisible();
			expect(await getMails(token)).toHaveLength(1);
		});
	});
});
