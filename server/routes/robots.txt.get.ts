import { createUrl } from "@acdh-oeaw/lib";
import { defineEventHandler } from "nuxt/server";

import site from "#site-metadata";

export default defineEventHandler((event) => {
	const { baseUrl, bots } = site;
	const lines = ["User-Agent: *", "Allow: /", `Host: ${baseUrl}`];

	if (bots === "enabled") {
		lines.push(`Sitemap: ${String(createUrl({ baseUrl, pathname: "sitemap.xml" }))}`);
	}

	const robots = lines.join("\n");

	if (!event.res.headers.has("content-type")) {
		event.res.headers.set("content-type", "text/plain");
	}
	return robots;
});
