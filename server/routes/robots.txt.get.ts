import { createUrl } from "@acdh-oeaw/lib";
import { defineEventHandler, useRuntimeConfig } from "nuxt/server";

export default defineEventHandler((event) => {
	const { baseUrl, bots } = useRuntimeConfig().public.app;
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
