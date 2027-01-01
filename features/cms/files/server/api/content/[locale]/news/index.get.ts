import { defineEventHandler } from "nuxt/server";

import { getLocalizedContent } from "#/server/cms/content.ts";

export default defineEventHandler(async (event) => {
	const content = await getLocalizedContent(event);
	const news = await content.list("news");

	return news.map(({ data: { publicationDate, summary, title }, id }) => {
		return { id, publicationDate, summary, title };
	});
});
