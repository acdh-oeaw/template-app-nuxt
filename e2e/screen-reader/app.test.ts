import { type NVDAPlaywright, nvdaTest as test } from "@guidepup/playwright";
import { expect } from "@playwright/test";

import { createI18n } from "#/e2e/lib/fixtures/i18n.ts";

/**
 * Matches a single announcement with all parts. Their order, and the punctuation between them,
 * differ between commands and versions.
 */
function phrase(...parts: Array<string>): RegExp {
	const escaped = parts.map((part) => part.replaceAll(/[$()*+.?[\\\]^{|}]/g, String.raw`\$&`));

	return new RegExp(escaped.map((part) => `(?=.*${part})`).join(""), "i");
}

/** Returns what NVDA says while the action runs. */
async function listen(nvda: NVDAPlaywright, action: () => Promise<void>): Promise<string> {
	const start = (await nvda.spokenPhraseLog()).length;
	await action();

	return (await nvda.spokenPhraseLog()).slice(start).join("\n");
}

test.describe("screen reader", () => {
	test.beforeEach(async ({ page, nvda }) => {
		const i18n = await createI18n(page, "en");
		await page.goto("/en");
		/** Only rendered after the page has hydrated. */
		await expect(
			page.getByRole("radio", { name: i18n.t("ColorSchemeSwitcher.color-schemes.system") }),
		).toBeEnabled();
		await nvda.navigateToWebContent();
	});

	test.afterEach(async ({ nvda }, testInfo) => {
		await testInfo.attach("spoken-phrases.txt", {
			body: (await nvda.spokenPhraseLog()).join("\n"),
			contentType: "text/plain",
		});
	});

	test("should announce landmarks", async ({ page, nvda }) => {
		const i18n = await createI18n(page, "en");

		const spoken = await listen(nvda, async () => {
			await nvda.navigateNextLandmarkUntil(phrase(i18n.t("AppFooter.navigation-secondary")), {
				maxNavigationAttempts: 12,
			});
		});

		expect(spoken).toMatch(/banner landmark/i);
		expect(spoken).toMatch(phrase(i18n.t("AppHeader.navigation-main"), "navigation landmark"));
		expect(spoken).toMatch(phrase(i18n.t("LocaleSwitcher.label"), "navigation landmark"));
		expect(spoken).toMatch(/main landmark/i);
		expect(spoken).toMatch(/content ?info landmark/i);
	});

	test("should move to the main content with the skip link", async ({ page, nvda }) => {
		const i18n = await createI18n(page, "en");

		/** NVDA starts reading at the first element. */
		expect(await nvda.lastSpokenPhrase()).toMatch(
			phrase(i18n.t("DefaultLayout.skip-to-main-content"), "link"),
		);

		const spoken = await listen(nvda, async () => {
			await nvda.act();
			await expect(page.getByRole("main")).toBeFocused();
		});

		expect(spoken).toMatch(/main landmark/i);
	});

	test("should announce the title after navigating", async ({ page, nvda }) => {
		const i18n = await createI18n(page, "en");
		const title = i18n.t("ImprintPage.title");

		await nvda.navigateNextLinkUntil(phrase(i18n.t("AppFooter.links.imprint")), {
			maxNavigationAttempts: 30,
		});

		await nvda.act();
		await expect(page).toHaveURL("/en/imprint");
		await expect
			.poll(async () => (await nvda.spokenPhraseLog()).at(-1), { timeout: 10_000 })
			.toMatch(phrase(title, i18n.t("DefaultLayout.meta.title")));

		await nvda.navigateToWebContent();
		await nvda.perform(nvda.keyboardCommands.moveToNextHeadingLevel1);
		expect(await nvda.lastSpokenPhrase()).toMatch(phrase(title, "heading", "level 1"));
	});

	test("should announce languages and the current one", async ({ page, nvda }) => {
		const i18n = await createI18n(page, "en");

		await nvda.navigateNextLandmarkUntil(phrase(i18n.t("LocaleSwitcher.label")), {
			maxNavigationAttempts: 6,
		});
		const spoken = await listen(nvda, async () => {
			await nvda.navigateNextLinkUntil(phrase("English"), { maxNavigationAttempts: 3 });
		});

		expect(spoken).toMatch(phrase("English", "link", "current page"));
	});

	test("should announce color schemes and the selected one", async ({ page, nvda }) => {
		const i18n = await createI18n(page, "en");

		/** The radio buttons are the only form fields of the page. */
		const spoken = await listen(nvda, async () => {
			await nvda.perform(nvda.keyboardCommands.moveToNextFormField);
		});

		expect(spoken).toMatch(
			phrase(
				i18n.t("ColorSchemeSwitcher.label"),
				i18n.t("ColorSchemeSwitcher.color-schemes.system"),
				"radio button",
			),
		);
		expect(spoken).toMatch(/(?<!not )checked/i);
	});
});
