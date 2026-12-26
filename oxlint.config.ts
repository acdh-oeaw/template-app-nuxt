import { defineConfig } from "oxlint";

import { base } from "./config/oxlint/base.ts";
import { playwright } from "./config/oxlint/playwright.ts";
import { settings as tailwindcssSettings, tailwindcss } from "./config/oxlint/tailwindcss.ts";
import { vue } from "./config/oxlint/vue.ts";

/**
 * Every rule is configured explicitly in `config/oxlint`, so no rule is enabled by its category.
 * `categories`, `env`, and `settings` are not inherited through `extends`.
 */
const config = defineConfig({
	categories: {
		correctness: "off",
		nursery: "off",
		pedantic: "off",
		perf: "off",
		restriction: "off",
		style: "off",
		suspicious: "off",
	},
	extends: [base, playwright, tailwindcss, vue],
	env: {
		browser: true,
		builtin: true,
		esnext: true,
		node: true,
	},
	ignorePatterns: ["content/**", "public/**"],
	options: {
		reportUnusedDisableDirectives: "error",
		typeAware: true,
	},
	settings: {
		...tailwindcssSettings,
	},
});

export default config;
