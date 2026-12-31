import {
	createTypesenseIndexClient,
	indexDocuments,
	isTypesenseHealthy,
} from "@acdh-oeaw/typesense-lib";
import { expect } from "@playwright/test";

import { searchCollection, type SearchDocument } from "#/server/search/collection.ts";

/** More than fit on one page of results. */
export const bridgeCount = 25;

const documents: Array<SearchDocument> = [
	{ id: "vienna", title: "Vienna", body: "The capital of <b>Austria</b>." },
	...Array.from({ length: bridgeCount }, (_, index) => {
		return {
			id: `bridge-${String(index + 1)}`,
			title: `Bridge ${String(index + 1)}`,
			body: "A bridge over the Danube.",
		};
	}),
];

/** Playwright runs this once before the tests. */
// oxlint-disable-next-line import/no-default-export -- required by playwright.
export default async function indexSearchDocuments(): Promise<void> {
	const url = process.env.NUXT_TYPESENSE_URL!;

	await expect
		.poll(() => isTypesenseHealthy({ url }), {
			message: `Typesense is not running on ${url}. Start it with \`docker compose up --detach typesense\`.`,
			timeout: 30_000,
		})
		.toBe(true);

	await indexDocuments(searchCollection, documents, {
		client: createTypesenseIndexClient({ apiKey: process.env.TYPESENSE_INDEX_API_KEY!, url }),
		name: process.env.NUXT_TYPESENSE_COLLECTION!,
	});
}
