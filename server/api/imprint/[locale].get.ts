import { createUrl, createUrlSearchParams } from "@acdh-oeaw/lib";
import { createError, defineEventHandler, getRouterParam, useAppConfig } from "nuxt/server";

import { isValidLocale } from "#/app/config/i18n.config.ts";

export default defineEventHandler(async (event) => {
	const locale = getRouterParam(event, "locale");
	if (locale == null || !isValidLocale(locale)) {
		throw createError({ status: 404 });
	}

	const { imprintServiceBaseUrl, imprintCustomConfig, serviceId } = useAppConfig().app;
	const url = createUrl({
		baseUrl: imprintServiceBaseUrl,
		pathname: `/${serviceId}`,
		searchParams: createUrlSearchParams({ locale, redmine: imprintCustomConfig }),
	});

	const signal = AbortSignal.timeout(3000);
	const response = await fetch(url, { signal }).catch((error: unknown) => {
		throw createError({ status: 502, message: "Failed to load imprint", cause: error });
	});
	if (!response.ok) {
		throw createError({ status: response.status, message: "Failed to load imprint" });
	}
	const html = await response.text().catch((error: unknown) => {
		throw createError({ status: 502, message: "Failed to load imprint", cause: error });
	});

	// The app embeds HTML from the trusted ACDH service. Serve this endpoint as plain text.
	event.res.headers.set("content-type", "text/plain; charset=utf-8");
	event.res.headers.set("x-content-type-options", "nosniff");
	return html;
});
