import { createUrl } from "@acdh-oeaw/lib";
import { createError, defineEventHandler, getRouterParam } from "nuxt/server";

import { isValidLocale } from "#/app/config/i18n.config.ts";
import { cms } from "#/server/cms/server.ts";
import { escapeXml } from "#/server/utils/escape-xml.ts";
import { createServerI18n } from "#/server/utils/server-i18n.ts";
import site from "#site-metadata";

const maxItems = 20;

function getUrl(pathname: string) {
	return escapeXml(String(createUrl({ baseUrl: site.baseUrl, pathname })));
}

/** @see {@link https://www.rssboard.org/rss-specification} */
export default defineEventHandler(async (event) => {
	const locale = getRouterParam(event, "locale");

	if (locale == null || !isValidLocale(locale)) {
		throw createError({ status: 404 });
	}

	const { t } = createServerI18n(locale);

	/** Only reads published entries, also in previews. */
	const news = await cms.createReader().withLocale(locale).list("news");

	event.res.headers.set("content-type", "application/rss+xml; charset=utf-8");

	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
		"<channel>",
		`<title>${escapeXml(t("DefaultLayout.meta.title"))}</title>`,
		`<link>${getUrl(`/${locale}`)}</link>`,
		`<description>${escapeXml(t("DefaultLayout.meta.description"))}</description>`,
		`<language>${locale}</language>`,
		`<atom:link href="${getUrl(`/${locale}/rss.xml`)}" rel="self" type="application/rss+xml"/>`,
		...news
			.slice(0, maxItems)
			.flatMap(({ data: { publicationDate, summary, title }, id }) => [
				"<item>",
				`<title>${escapeXml(title)}</title>`,
				`<link>${getUrl(`/${locale}/news/${id}`)}</link>`,
				`<guid>${getUrl(`/${locale}/news/${id}`)}</guid>`,
				`<pubDate>${new Date(publicationDate).toUTCString()}</pubDate>`,
				`<description>${escapeXml(summary)}</description>`,
				"</item>",
			]),
		"</channel>",
		"</rss>",
	].join("\n");
});
