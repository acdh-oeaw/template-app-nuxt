import { existsSync } from "node:fs";
import { join } from "node:path";
import { loadEnvFile } from "node:process";

import { defineConfig, devices } from "@playwright/test";
import isCI from "is-in-ci";

// Load env files here so the VS Code Playwright extension also picks them up.
for (const fileName of [".env.test.local", ".env.local", ".env.test", ".env"]) {
	const filePath = join(import.meta.dirname, "..", fileName);
	if (existsSync(filePath)) {
		loadEnvFile(filePath);
	}
}

const port = Number(process.env.PORT) || 3000;
const baseUrl = `http://localhost:${String(port)}`;

export default defineConfig({
	testDir: "../e2e",
	snapshotDir: "../e2e/snapshots",
	updateSnapshots: "none",
	fullyParallel: true,
	forbidOnly: isCI,
	retries: isCI ? 2 : 0,
	maxFailures: 10,
	workers: isCI ? 1 : undefined,
	reporter: isCI ? [["github"], ["html", { open: "never" }]] : [["html"]],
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
		command: `node ./e2e/lib/start-production-server.ts ${String(port)}`,
		cwd: join(import.meta.dirname, ".."),
		url: baseUrl,
		reuseExistingServer: !isCI,
	},
});
