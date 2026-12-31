import { createGetContent } from "@acdh-oeaw/cms/nuxt/server";
import type { RequestEvent } from "nuxt/schema";
import { createError, getRouterParam } from "nuxt/server";

import { isValidLocale } from "#/app/config/i18n.config.ts";
import { cms } from "#/server/cms/server.ts";

const getContent = createGetContent(cms);

/** Reads the content in the `locale` of the route. Includes drafts in previews. */
export async function getLocalizedContent(event: RequestEvent) {
	const locale = getRouterParam(event, "locale");

	if (locale == null || !isValidLocale(locale)) {
		throw createError({ status: 404 });
	}

	return (await getContent(event)).withLocale(locale);
}
