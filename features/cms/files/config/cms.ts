import { defineNuxtModule } from "@nuxt/kit";

/** Adds the admin ui at `/admin`, and the api of the cms, see `docs/cms.md`. */
export default defineNuxtModule({
	moduleDependencies: {
		"@acdh-oeaw/cms/nuxt": {
			overrides: {
				admin: {
					brand: { icon: "/icon.svg", name: "ACDH App" },
					config: "~~/shared/cms/config.ts",
				},
				server: "~~/server/cms/server.ts",
			},
		},
	},
	setup(_, nuxt) {
		/** Set with `NUXT_CMS_*` variables when the server starts. */
		nuxt.options.runtimeConfig.cms = {
			directory: "",
			editors: "",
			github: {
				apiUrl: "https://api.github.com",
				clientId: "",
				clientSecret: "",
				repository: "",
				token: "",
				url: "https://github.com",
			},
			sessionSecret: "",
		};
	},
});
