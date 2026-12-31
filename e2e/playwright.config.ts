import { join } from "node:path";

import { defineConfig, devices } from "@playwright/test";
import isCI from "is-in-ci";

import { baseUrl, isPortPinned } from "#/e2e/lib/environment.ts";

export default defineConfig({
	testDir: "../e2e",
	snapshotDir: "../e2e/snapshots",
	updateSnapshots: "none",
	fullyParallel: true,
	forbidOnly: isCI,
	retries: isCI ? 2 : 0,
	maxFailures: 10,
	/** Need a screen reader, see `screen-reader.config.ts`. */
	testIgnore: "screen-reader/**",
	workers: isCI ? 1 : undefined,
	reporter: isCI ? [["github"], ["html", { open: "never" }]] : [["html"]],
	expect: {
		toHaveScreenshot: {
			stylePath: join(import.meta.dirname, "lib", "snapshots.css"),
		},
	},
	use: {
		baseURL: baseUrl,
		screenshot: "on-first-failure",
		trace: "on-first-retry",
	},
	projects: [
		{
			name: "chromium",
			use: { ...devices["Desktop Chrome"], channel: "chromium" },
		},
		{
			name: "firefox",
			use: { ...devices["Desktop Firefox"] },
		},
		{
			name: "webkit",
			use: { ...devices["Desktop Safari"] },
		},
		/** Test against mobile viewports. */
		// {
		// 	name: "Mobile Chrome",
		// 	use: { ...devices["Pixel 5"] },
		// },
		// {
		// 	name: "Mobile Safari",
		// 	use: { ...devices["iPhone 12"] },
		// },
		/** Test against branded browsers. */
		// {
		// 	name: "Microsoft Edge",
		// 	use: { ...devices["Desktop Edge"], channel: "msedge" },
		// },
		// {
		// 	name: "Google Chrome",
		// 	use: { ...devices["Desktop Chrome"], channel: "chrome" },
		// },
	],
	webServer: {
		/** Builds the app with the settings from `environment.ts`, and starts it. */
		command: "node ./e2e/lib/start-server.ts",
		cwd: join(import.meta.dirname, ".."),
		url: baseUrl,
		timeout: 5 * 60 * 1000,
		reuseExistingServer: !isCI && isPortPinned,
	},
});
