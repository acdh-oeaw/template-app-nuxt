import { defineNuxtModule } from "@nuxt/kit";

import { locales } from "#/app/config/i18n.config.ts";

export default defineNuxtModule({
	setup(_options, nuxt) {
		nuxt.hook("nitro:config", (config) => {
			if (config.static !== true) {
				return;
			}

			config.prerender ??= {};
			config.prerender.routes ??= [];
			config.prerender.routes.push(...locales.map((locale) => `/api/imprint/${locale}`));
		});
	},
});
