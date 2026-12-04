import { createUrl } from "@acdh-oeaw/lib";
import { defineEventHandler, useRuntimeConfig } from "nuxt/server";

/**
 * Search engine crawlers which are allowed to crawl non-indexable deployments, so they can see the
 * `x-robots-tag: noindex` response header. A page disallowed via `robots.txt` is never fetched, and
 * can therefore still end up in search results (without content) when it is linked from elsewhere.
 *
 * Product tokens match by prefix, i.e. "Googlebot" also matches "Googlebot-Image".
 */
const indexingBots = ["Googlebot", "Bingbot", "Applebot", "DuckDuckBot", "YandexBot"];

export default defineEventHandler((event) => {
	const { baseUrl, bots } = useRuntimeConfig().public.app;
	const isIndexable = bots === "enabled";

	const lines = isIndexable
		? [
				"User-Agent: *",
				"Allow: /",
				`Host: ${baseUrl}`,
				`Sitemap: ${String(createUrl({ baseUrl, pathname: "sitemap.xml" }))}`,
			]
		: [
				...indexingBots.map((bot) => {
					return `User-Agent: ${bot}`;
				}),
				"Allow: /",
				"",
				"User-Agent: *",
				"Disallow: /",
				"",
				`Host: ${baseUrl}`,
			];

	const robots = lines.join("\n");

	if (!event.res.headers.has("content-type")) {
		event.res.headers.set("content-type", "text/plain");
	}
	return robots;
});
