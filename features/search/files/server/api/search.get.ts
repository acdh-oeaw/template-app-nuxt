import { createTypesenseSearchClient } from "@acdh-oeaw/typesense-lib";
import { createError, defineEventHandler, getQuery, useRuntimeConfig } from "nuxt/server";
import * as v from "valibot";

import { searchCollection } from "#/server/search/collection.ts";

const perPage = 20;

const querySchema = v.object({
	q: v.optional(v.pipe(v.string(), v.trim(), v.maxLength(200)), ""),
	page: v.optional(
		v.pipe(v.string(), v.toNumber(), v.integer(), v.minValue(1), v.maxValue(1000)),
		"1",
	),
});

const configSchema = v.object({
	apiKey: v.pipe(v.string(), v.nonEmpty()),
	collection: v.pipe(v.string(), v.nonEmpty()),
	url: v.pipe(v.string(), v.url()),
});

export default defineEventHandler(async (event) => {
	const query = v.safeParse(querySchema, getQuery(event));

	if (!query.success) {
		throw createError({ status: 400, message: "Invalid search params" });
	}

	const { page, q } = query.output;

	if (q === "") {
		return { hits: [], page: 1, pageCount: 0, total: 0 };
	}

	try {
		const { apiKey, collection, url } = v.parse(configSchema, useRuntimeConfig().typesense);
		const client = createTypesenseSearchClient({ apiKey, url });
		const result = await client.collection(searchCollection, { name: collection }).search({
			q,
			queryBy: ["title", "body"],
			highlightFields: ["title", "body"],
			page,
			perPage,
		});

		return {
			hits: result.hits.map(({ document, highlights }) => {
				return {
					id: document.id,
					/** Fields without a match have no highlight. */
					title: highlights.title ?? [{ text: document.title, isMatch: false }],
					body: highlights.body ?? [{ text: document.body, isMatch: false }],
				};
			}),
			page,
			pageCount: result.totalPages,
			total: result.found,
		};
	} catch (error) {
		throw createError({ status: 502, message: "Search failed", cause: error });
	}
});
