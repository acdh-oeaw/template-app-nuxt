import type { Page } from "@playwright/test";

import { defaultLocale } from "#/app/config/i18n.config.ts";
import type { I18n } from "#/e2e/lib/fixtures/i18n.ts";
import { expect, test } from "#/e2e/lib/test.ts";

function getDrawer(page: Page, i18n: I18n) {
	const dialog = page.getByRole("dialog", { name: i18n.t("AppHeader.menu") });

	return {
		close: dialog.getByRole("button", { name: i18n.t("AppHeader.close-menu") }),
		dialog,
		home: dialog.getByRole("link", { name: i18n.t("AppHeader.links.home") }),
		menu: page.getByRole("button", { name: i18n.t("AppHeader.menu"), exact: true }),
	};
}

test.describe("navigation drawer", () => {
	test.use({ viewport: { width: 393, height: 800 } });

	test.beforeEach(async ({ createIndexPage, page }) => {
		const { indexPage, i18n } = await createIndexPage(defaultLocale);
		await indexPage.goto();
		/**
		 * Buttons do nothing before the page has hydrated, and the color schemes are only rendered
		 * after.
		 */
		await expect(
			page.getByRole("radio", { name: i18n.t("ColorSchemeSwitcher.color-schemes.system") }),
		).toBeEnabled();
	});

	test("should close with escape and the button, and return focus", async ({
		createI18n,
		page,
	}) => {
		const { close, dialog, home, menu } = getDrawer(page, await createI18n(defaultLocale));

		await expect(dialog).toBeHidden();
		await menu.press("Enter");
		await expect(dialog).toBeVisible();
		await home.focus();
		await page.keyboard.press("Escape");
		await expect(dialog).toBeHidden();
		await expect(menu).toBeFocused();

		await menu.press("Enter");
		await close.click();
		await expect(dialog).toBeHidden();
		await expect(menu).toBeFocused();
	});

	test("should close with a click on the page, but not on the panel", async ({
		createI18n,
		page,
	}) => {
		const { dialog, menu } = getDrawer(page, await createI18n(defaultLocale));

		await menu.click();
		/** Waits until the panel stops moving. */
		await dialog.click({ position: { x: 100, y: 700 } });
		await expect(dialog).toBeVisible();
		await page.mouse.click(10, 400);
		await expect(dialog).toBeHidden();
	});

	test("should keep focus in the panel", async ({ createI18n, page }) => {
		const { dialog, menu } = getDrawer(page, await createI18n(defaultLocale));

		await menu.press("Enter");
		await expect(dialog).toBeVisible();
		await expect(dialog).toHaveAttribute("aria-modal", "true");

		for (let index = 0; index < 8; index++) {
			await page.keyboard.press("Tab");
			/** Focus can also move to the browser itself, but not to the page. */
			await expect
				.poll(() =>
					dialog.evaluate(
						(element) =>
							element.contains(document.activeElement) || document.activeElement === document.body,
					),
				)
				.toBe(true);
		}
	});

	test("should close when the window becomes large", async ({ createI18n, page }) => {
		const i18n = await createI18n(defaultLocale);
		const { dialog, menu } = getDrawer(page, i18n);

		await menu.click();
		await expect(dialog).toBeVisible();
		await page.setViewportSize({ width: 1280, height: 800 });
		await expect(dialog).toBeHidden();
		await page
			.getByRole("navigation", { name: i18n.t("AppHeader.navigation-main") })
			.getByRole("button", { name: i18n.t("AppHeader.links.info") })
			.click();
	});
});

test.describe("navigation drawer without javascript", () => {
	test.use({ javaScriptEnabled: false, viewport: { width: 393, height: 800 } });

	test("should be part of the page", async ({ createIndexPage, page }) => {
		const { indexPage, i18n } = await createIndexPage(defaultLocale);
		await indexPage.goto();
		const { close, dialog } = getDrawer(page, i18n);

		await expect(dialog).toBeVisible();
		await expect(dialog).not.toHaveAttribute("aria-modal", "true");
		await expect(close).toBeHidden();

		const dialogBox = (await dialog.boundingBox())!;
		const mainBox = (await page.getByRole("main").boundingBox())!;
		expect(mainBox.y).toBeGreaterThanOrEqual(dialogBox.y + dialogBox.height);
	});
});
