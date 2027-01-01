import {
	collection,
	createMediaCollection,
	defineConfig,
	fields,
	optional,
} from "@acdh-oeaw/cms/schema";
import * as v from "valibot";

import type { Locale } from "#/app/config/i18n.config.ts";

declare module "@acdh-oeaw/cms/schema" {
	interface Register {
		locale: Locale;
	}
}

/** The admin ui imports this in the browser, so it must not import server code. */
export const config = defineConfig({
	/** New entries start with the first one. */
	locales: {
		en: { label: "English" },
		de: { label: "Deutsch" },
	} satisfies Record<Locale, { label: string }>,
	collections: {
		media: createMediaCollection({ translated: true }),
		news: collection({
			label: "News",
			path: "content/news",
			slug: { from: "title" },
			sort: { field: "publicationDate", direction: "desc" },
			contentField: "content",
			fields: {
				publicationDate: fields.date({ label: "Publication date" }),
				image: optional(fields.image({ label: "Image" })),
			},
			translatedFields: {
				title: fields.text({ label: "Title", validation: [v.minLength(1)] }),
				summary: fields.textarea({ label: "Summary", validation: [v.minLength(1)] }),
				content: fields.richText({
					label: "Content",
					marks: ["bold", "italic", "link"],
					nodes: ["heading", "bulletList", "orderedList", "blockquote"],
					linkCollections: ["news", "media"],
				}),
			},
			preview({ id, locale }) {
				return `/${locale}/news/${id}`;
			},
		}),
	},
});
