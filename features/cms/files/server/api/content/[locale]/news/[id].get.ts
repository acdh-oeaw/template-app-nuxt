import { createError, defineEventHandler, getRouterParam } from "nuxt/server";

import { getLocalizedContent } from "#/server/cms/content.ts";
import { cms } from "#/server/cms/server.ts";

const imageWidths = [320, 640, 960, 1280];

export default defineEventHandler(async (event) => {
	const content = await getLocalizedContent(event);
	const entry = await content.entry("news", getRouterParam(event, "id", { decode: true }) ?? "");

	if (entry?.isTranslated !== true) {
		throw createError({ status: 404 });
	}

	const { image: imageId, publicationDate, summary, title } = entry.data;
	const image = imageId != null ? await content.entry("media", imageId) : undefined;

	return {
		content: await content.resolveLinks(entry.data.content),
		image:
			image != null
				? {
						alt: image.isTranslated ? image.data.alt : "",
						height: image.data.height,
						src: cms.getImageUrl(image.id, image.data, { width: 960 }),
						srcset: cms.getImageSrcSet(image.id, image.data, imageWidths),
						width: image.data.width,
					}
				: undefined,
		publicationDate,
		summary,
		title,
	};
});
