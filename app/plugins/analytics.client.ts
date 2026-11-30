import { isNonEmptyString } from "@acdh-oeaw/lib";

import { defineNuxtPlugin, useAppConfig } from "#app";
import { useScriptMatomoAnalytics } from "#imports";

export default defineNuxtPlugin({
	setup() {
		const { matomoBaseUrl, matomoId } = useAppConfig().app;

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
