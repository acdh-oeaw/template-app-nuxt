import { createTypesenseIndexClient, indexDocuments } from "@acdh-oeaw/typesense-lib";
import * as v from "valibot";

import { searchCollection, type SearchDocument } from "#/server/search/collection.ts";

/** Replace these with the data of the app. */
const documents: Array<SearchDocument> = [
	{ id: "1", title: "Vienna", body: "The capital of Austria, on the Danube." },
	{ id: "2", title: "Graz", body: "The second largest city of Austria, in Styria." },
	{ id: "3", title: "Innsbruck", body: "A city in the Alps, the capital of Tyrol." },
];

const env = v.parse(
	v.object({
		NUXT_TYPESENSE_COLLECTION: v.pipe(v.string(), v.nonEmpty()),
		NUXT_TYPESENSE_URL: v.pipe(v.string(), v.url()),
		TYPESENSE_INDEX_API_KEY: v.pipe(v.string(), v.nonEmpty()),
	}),
	process.env,
);

await indexDocuments(searchCollection, documents, {
	client: createTypesenseIndexClient({
		apiKey: env.TYPESENSE_INDEX_API_KEY,
		url: env.NUXT_TYPESENSE_URL,
	}),
	name: env.NUXT_TYPESENSE_COLLECTION,
});

process.stdout.write(`Indexed ${String(documents.length)} documents.\n`);
