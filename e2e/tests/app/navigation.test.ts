import type { Page } from "@playwright/test";

import { defaultLocale } from "#/app/config/i18n.config.ts";
import type { I18n } from "#/e2e/lib/fixtures/i18n.ts";
import { expect, test } from "#/e2e/lib/test.ts";

/** Buttons do nothing before the page has hydrated, and the color schemes are only rendered after. */
async function waitForHydration(page: Page, i18n: I18n) {
	await expect(
		page.getByRole("radio", { name: i18n.t("ColorSchemeSwitcher.color-schemes.system") }),
	).toBeEnabled();
}

function getNavigation(page: Page, i18n: I18n) {
	const navigation = page.getByRole("navigation", { name: i18n.t("AppHeader.navigation-main") });

	return {
		navigation,
		dropdown: navigation.getByRole("button", { name: i18n.t("AppHeader.links.info") }),
		external: navigation.getByRole("link", { name: i18n.t("AppHeader.links.publisher") }),
		home: navigation.getByRole("link", { name: i18n.t("AppHeader.links.home") }),
		imprint: navigation.getByRole("link", { name: i18n.t("AppHeader.links.imprint") }),
		menu: page.getByRole("button", { name: i18n.t("AppHeader.menu") }),
	};
}

test.describe("dropdown in the navigation", () => {
	test.beforeEach(async ({ createIndexPage }) => {
		const { indexPage, i18n } = await createIndexPage(defaultLocale);
		await indexPage.goto();
		await waitForHydration(indexPage.page, i18n);
	});

	test("should open below the button, and close with a click outside", async ({
		createI18n,
		page,
	}) => {
		const { dropdown, imprint, menu } = getNavigation(page, await createI18n(defaultLocale));

		await expect(menu).toBeHidden();
		await expect(imprint).toBeHidden();
		await dropdown.click();
		await expect(dropdown).toHaveAttribute("aria-expanded", "true");
		await expect(imprint).toBeVisible();

		const buttonBox = (await dropdown.boundingBox())!;
		const linkBox = (await imprint.boundingBox())!;
		expect(linkBox.y).toBeGreaterThan(buttonBox.y + buttonBox.height);
		expect(Math.abs(linkBox.x - buttonBox.x)).toBeLessThan(5);

		await page.getByRole("heading", { level: 1 }).click();
		await expect(imprint).toBeHidden();
	});

	test("should close with escape, and when focus moves elsewhere", async ({ createI18n, page }) => {
		const { dropdown, external, imprint } = getNavigation(page, await createI18n(defaultLocale));

		await dropdown.press("Enter");
		await imprint.focus();
		await page.keyboard.press("Escape");
		await expect(imprint).toBeHidden();
		await expect(dropdown).toBeFocused();

		await dropdown.press("Enter");
		await external.focus();
		await page.getByRole("contentinfo").getByRole("link").first().focus();
		await expect(external).toBeHidden();
	});

	test("should close when navigating, and mark the current page", async ({ createI18n, page }) => {
		const { dropdown, home, imprint } = getNavigation(page, await createI18n(defaultLocale));

		await expect(home).toHaveAttribute("aria-current", "page");
		await expect(dropdown).toHaveCSS("text-decoration-line", "none");

		await dropdown.click();
		await imprint.click();
		await expect(page).toHaveURL("/en/imprint");
		await expect(imprint).toBeHidden();
		await expect(home).not.toHaveAttribute("aria-current", "page");
		await expect(dropdown).toHaveCSS("text-decoration-line", "underline");

		await dropdown.click();
		await expect(imprint).toHaveAttribute("aria-current", "page");
	});

	test("should mark links to other websites", async ({ createI18n, page }) => {
		const i18n = await createI18n(defaultLocale);
		const { dropdown, external, imprint } = getNavigation(page, i18n);

		await dropdown.click();
		await expect(external).toHaveAttribute("href", "https://www.oeaw.ac.at/acdh");
		await expect(external).toHaveAccessibleName(
			`${i18n.t("AppHeader.links.publisher")} ${i18n.t("NavLink.external")}`,
		);
		await expect(imprint).toHaveAccessibleName(i18n.t("AppHeader.links.imprint"));
	});

	test("should not have accessibility issues when open", async ({
		createAccessibilityScanner,
		createI18n,
		page,
	}) => {
		const { dropdown, imprint } = getNavigation(page, await createI18n(defaultLocale));

		await dropdown.click();
		await expect(imprint).toBeVisible();

		const { getViolations } = await createAccessibilityScanner();
		expect(await getViolations()).toStrictEqual([]);
	});
});

test.describe("navigation on small screens", () => {
	test.use({ viewport: { width: 320, height: 800 } });

	test("should open, and close with escape", async ({ createIndexPage, page }) => {
		const { indexPage, i18n } = await createIndexPage(defaultLocale);
		await indexPage.goto();
		await waitForHydration(page, i18n);
		const { home, menu } = getNavigation(page, i18n);

		await expect(home).toBeHidden();
		await expect(menu).toHaveAttribute("aria-expanded", "false");
		await menu.press("Enter");
		await expect(menu).toHaveAttribute("aria-expanded", "true");
		await home.focus();
		await page.keyboard.press("Escape");
		await expect(home).toBeHidden();
		await expect(menu).toBeFocused();
	});

	test("should close when navigating, also to the current page", async ({
		createIndexPage,
		page,
	}) => {
		const { indexPage, i18n } = await createIndexPage(defaultLocale);
		await indexPage.goto();
		await waitForHydration(page, i18n);
		const { home, imprint, menu, navigation } = getNavigation(page, i18n);

		await menu.click();
		await home.click();
		await expect(navigation).toBeHidden();

		await menu.click();
		await navigation.getByText(i18n.t("AppHeader.links.info")).click();
		await imprint.click();
		await expect(page).toHaveURL("/en/imprint");
		await expect(navigation).toBeHidden();

		await menu.click();
		await page.goBack();
		await expect(page).toHaveURL("/en");
		await expect(navigation).toBeHidden();
	});

	test("should not have accessibility issues when open", async ({
		createAccessibilityScanner,
		createIndexPage,
		page,
	}) => {
		const { indexPage, i18n } = await createIndexPage(defaultLocale);
		await indexPage.goto();
		await waitForHydration(page, i18n);
		const { imprint, menu, navigation } = getNavigation(page, i18n);

		await menu.click();
		await navigation.getByText(i18n.t("AppHeader.links.info")).click();
		await expect(imprint).toBeVisible();

		const { getViolations } = await createAccessibilityScanner();
		expect(await getViolations()).toStrictEqual([]);
	});
});

test.describe("navigation without javascript", () => {
	test.use({ javaScriptEnabled: false });

	for (const width of [320, 1280]) {
		test(`should show all links on screens of ${String(width)}px`, async ({
			createIndexPage,
			page,
		}) => {
			await page.setViewportSize({ width, height: 800 });
			const { indexPage, i18n } = await createIndexPage(defaultLocale);
			await indexPage.goto();
			const { home, imprint, menu, navigation } = getNavigation(page, i18n);

			await expect(menu).toBeHidden();
			await expect(home).toBeVisible();
			await navigation.getByText(i18n.t("AppHeader.links.info")).click();
			await expect(imprint).toBeVisible();
		});
	}
});
