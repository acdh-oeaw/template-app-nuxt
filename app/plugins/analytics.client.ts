import { isNonEmptyString } from "@acdh-oeaw/lib";

import { defineNuxtPlugin, useRuntimeConfig } from "#app";
import { useScriptMatomoAnalytics } from "#imports";

export default defineNuxtPlugin({
	setup() {
		const env = useRuntimeConfig();
		const { matomoBaseUrl, matomoId } = env.public.app;

		if (!isNonEmptyString(matomoBaseUrl) || !isNonEmptyString(matomoId)) {
			return;
		}

		/** Provided by `@nuxt/scripts`. */
		const { proxy } = useScriptMatomoAnalytics({
			matomoUrl: matomoBaseUrl,
			siteId: matomoId,
			disableCookies: true,
			enableLinkTracking: true,
		});

		proxy._paq.push(["enableHeartBeatTimer"]);
	},
});
