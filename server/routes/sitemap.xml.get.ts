import { createUrl } from "@acdh-oeaw/lib";
import { defineEventHandler } from "nuxt/server";

import site from "#site-metadata";

export default defineEventHandler((event) => {
	event.res.headers.set("content-type", "application/xml");
	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
		...site.paths.flatMap((pathname) => {
			const url = String(createUrl({ baseUrl: site.baseUrl, pathname }));
			return ["<url>", `<loc>${url.replaceAll("&", "&amp;")}</loc>`, "</url>"];
		}),
		"</urlset>",
	].join("\n");
});
