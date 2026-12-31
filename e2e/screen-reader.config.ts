import { withGuidepup } from "@guidepup/playwright";
import { devices } from "@playwright/test";
import isCI from "is-in-ci";

import { baseUrl } from "#/e2e/lib/environment.ts";
import config from "#/e2e/playwright.config.ts";

/**
 * Runs one test at a time in a visible browser, because a screen reader only reads the focused
 * window.
 */
export default withGuidepup({
	testDir: "./screen-reader",
	forbidOnly: isCI,
	/** Screen readers sometimes miss a key press. */
	retries: isCI ? 2 : 0,
	reporter: isCI ? [["github"], ["html", { open: "never" }]] : [["html"]],
	reportSlowTests: null,
	timeout: 5 * 60 * 1000,
	use: {
		baseURL: baseUrl,
		screenshot: "on-first-failure",
		trace: "on-first-retry",
	},
	projects: [
		{
			name: "chrome",
			use: { ...devices["Desktop Chrome"], channel: "chrome" },
		},
	],
	webServer: config.webServer,
});
