import type { Config } from "stylelint";

const config = {
	extends: "@acdh-oeaw/stylelint-config",
	rules: {
		"at-rule-prelude-no-invalid": [true, { ignoreAtRules: ["apply", "media"] }],
	},
} satisfies Config;

export default config;
