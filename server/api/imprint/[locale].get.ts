import { createUrl, createUrlSearchParams } from "@acdh-oeaw/lib";
import { createError, defineEventHandler, getRouterParam, useRuntimeConfig } from "nuxt/server";

import { isValidLocale } from "@/config/i18n.config";

export default defineEventHandler(async (event) => {
	const locale = getRouterParam(event, "locale");
	if (locale == null || !isValidLocale(locale)) {
		throw createError({ statusCode: 404 });
	}

	const { imprintServiceBaseUrl, imprintCustomConfig, serviceId } = useRuntimeConfig().public.app;
	const url = createUrl({
		baseUrl: imprintServiceBaseUrl,
		pathname: `/${serviceId}`,
		searchParams: createUrlSearchParams({ locale, redmine: imprintCustomConfig }),
	});

	const signal = AbortSignal.timeout(3000);
	const response = await fetch(url, { signal }).catch(() => {
		throw createError({ statusCode: 502, message: "Failed to load imprint" });
	});
	if (!response.ok) {
		throw createError({ statusCode: response.status, message: "Failed to load imprint" });
	}
	const html = await response.text().catch(() => {
		throw createError({ statusCode: 502, message: "Failed to load imprint" });
	});

	// The app embeds HTML from the trusted ACDH service. Serve this endpoint as plain text.
	event.res.headers.set("content-type", "text/plain; charset=utf-8");
	event.res.headers.set("x-content-type-options", "nosniff");
	return html;
});
