import { defineConfig } from "oxlint";

export const vueQuery = defineConfig({
	jsPlugins: [{ name: "vue-query", specifier: "@tanstack/eslint-plugin-query" }],
	rules: {
		"vue-query/exhaustive-deps": "error",
		"vue-query/infinite-query-property-order": "error",
		"vue-query/mutation-property-order": "error",
		/** Only about renders in react. */
		"vue-query/no-rest-destructuring": "off",
		"vue-query/no-unfiltered-cache-subscribe": "error",
		/** Only for the dependencies of react hooks. */
		"vue-query/no-unstable-deps": "off",
		/** Needs types, which oxlint does not provide to plugins. */
		"vue-query/no-void-query-fn": "off",
		"vue-query/prefer-query-options": "error",
		"vue-query/stable-query-client": "error",
	},
});
