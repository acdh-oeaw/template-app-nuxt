import { defineConfig } from "oxlint";

import { base } from "#/config/oxlint/base.ts";
import { playwright } from "#/config/oxlint/playwright.ts";
import { regexp } from "#/config/oxlint/regexp.ts";
import { tailwindcss, settings as tailwindcssSettings } from "#/config/oxlint/tailwindcss.ts";
import { vue } from "#/config/oxlint/vue.ts";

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
	extends: [base, playwright, regexp, tailwindcss, vue],
	env: {
		browser: true,
		builtin: true,
		esnext: true,
		node: true,
	},
	ignorePatterns: ["content/**", "features/**", "public/**"],
	options: {
		reportUnusedDisableDirectives: "error",
		typeAware: true,
	},
	settings: {
		...tailwindcssSettings,
	},
	overrides: [
		{
			/** Only `app/components/ui/` depends on the component library, so that it can be replaced. */
			files: ["app/**"],
			excludeFiles: ["app/components/ui/**"],
			rules: {
				"no-restricted-imports": [
					"error",
					{
						patterns: [
							{ group: ["./**", "../**"], message: "Use a subpath import (`#/*`)." },
							{ group: ["@ui-sdk/**"], message: "Use a component in `app/components/ui/`." },
						],
					},
				],
			},
		},
		{
			/** Nuxt and tooling load these files by their default export. */
			files: ["*.config.ts", "app/plugins/**", "config/**", "i18n/**", "server/**"],
			rules: {
				"import/no-default-export": "off",
			},
		},
		{
			files: ["config/environment.ts", "e2e/**", "scripts/**", "tests/**"],
			rules: {
				"node/no-process-env": "off",
			},
		},
		{
			/** Tests and scripts run steps in sequence on purpose, and match short, throwaway patterns. */
			files: ["e2e/**", "scripts/**", "tests/**"],
			rules: {
				"no-await-in-loop": "off",
				"prefer-named-capture-group": "off",
			},
		},
	],
});

export default config;
