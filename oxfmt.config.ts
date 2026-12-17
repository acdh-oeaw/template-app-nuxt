import { defineConfig } from "oxfmt";

const config = defineConfig({
	endOfLine: "lf",
	ignorePatterns: ["pnpm-workspace.yaml", "/content", "/e2e/snapshots", "/public"],
	jsdoc: true,
	sortImports: {
		groups: [
			"side_effect",
			"side_effect_style",
			"builtin",
			"external",
			["internal", "subpath"],
			["parent", "sibling", "index"],
			"style",
			"unknown",
		],
		internalPattern: ["#"],
	},
	sortPackageJson: {
		sortScripts: true,
	},
	sortTailwindcss: {
		stylesheet: "./app/styles/index.css",
	},
	tabWidth: 2,
	useTabs: true,
});

export default config;
