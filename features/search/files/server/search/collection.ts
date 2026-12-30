import { defineCollection, type DocumentInputOf } from "@acdh-oeaw/typesense-lib";
import * as v from "valibot";

export const searchCollection = defineCollection({
	/** Replaced with `NUXT_TYPESENSE_COLLECTION`, because environments share a Typesense server. */
	name: "documents",
	documentSchema: v.object({
		id: v.string(),
		title: v.string(),
		body: v.string(),
	}),
	fields: {
		title: {},
		body: {},
	},
});

export type SearchDocument = DocumentInputOf<typeof searchCollection>;
