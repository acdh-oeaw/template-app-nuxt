import * as path from "node:path";

import { defineConfig } from "oxlint";

const projectRoot = path.resolve(import.meta.dirname, "../..");

/** `settings` are not inherited through `extends`, so they are added in `oxlint.config.ts`. */
export const settings = {
	"better-tailwindcss": {
		entryPoint: path.resolve(projectRoot, "app/styles/index.css"),
	},
};

export const tailwindcss = defineConfig({
	jsPlugins: [{ name: "better-tailwindcss", specifier: "eslint-plugin-better-tailwindcss" }],
	overrides: [
		{
			/**
			 * Oxlint JS plugins currently only lint Vue script blocks, so these Tailwind rules do not
			 * check classes in Vue templates. Revisit when upstream adds template support.
			 *
			 * @see {@link https://github.com/oxc-project/oxc/issues/15761}
			 */
			files: ["app/**/*.{ts,tsx,vue}"],
			rules: {
				/** Correctness. */
				"better-tailwindcss/no-unknown-classes": ["error", { ignore: ["lead", "not-richtext"] }],
				"better-tailwindcss/no-conflicting-classes": "error",
				"better-tailwindcss/no-restricted-classes": "error",
				/** Style. */
				"better-tailwindcss/enforce-canonical-classes": "error",
				"better-tailwindcss/enforce-consistent-class-order": "off",
				"better-tailwindcss/enforce-consistent-important-position": "off",
				"better-tailwindcss/enforce-consistent-line-wrapping": "off",
				"better-tailwindcss/enforce-consistent-variable-syntax": "error",
				"better-tailwindcss/enforce-consistent-variant-order": "error",
				"better-tailwindcss/enforce-logical-properties": "error",
				"better-tailwindcss/enforce-shorthand-classes": "off",
				"better-tailwindcss/no-deprecated-classes": "error",
				"better-tailwindcss/no-duplicate-classes": "off",
				"better-tailwindcss/no-unnecessary-whitespace": "off",
			},
		},
	],
});
