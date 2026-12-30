# Vue Query

[Vue Query](https://tanstack.com/query/latest/docs/framework/vue/overview) caches data in the browser, and helps to
paginate, refresh and change it. For data which a page only needs once, `useFetch()` is enough.

The [plugin](../app/plugins/vue-query.ts) creates a cache for each request on the server, and sends its content to the
browser with the page.

## Define queries

Define each query as a function in `app/queries/` which returns
[`queryOptions()`](https://tanstack.com/query/latest/docs/framework/vue/guides/query-options), not inline in components.
Every use then has the same key and types. Include everything in the
[key](https://tanstack.com/query/latest/docs/framework/vue/guides/query-keys) which the response depends on, like the
locale and the page. Pass refs, so that the query runs again when they change:

```ts
import { queryOptions } from "@tanstack/vue-query";
import type { Ref } from "vue";

export function getProjectsOptions(locale: Ref<string>, page: Ref<number>) {
	return queryOptions({
		queryKey: ["projects", locale, page],
		queryFn({ signal }) {
			return $fetch("/api/projects", {
				query: { locale: locale.value, page: page.value },
				signal,
			});
		},
	});
}
```

## Use queries

To render the data on the server, wait for the query there. Without this, the browser requests it:

```ts
const { data, error, suspense } = useQuery(getProjectsOptions(locale, page));

onServerPrefetch(async () => {
	await suspense();
});
```

After changing data, request it again with the key from the same function:

```ts
await queryClient.invalidateQueries({ queryKey: getProjectsOptions(locale, page).queryKey });
```

- Everything in the cache is in the html of the page, so only request what the user may see.
- Data from the server counts as fresh for one minute, and is not requested again. Change `staleTime` in the plugin, or
  for single queries.
- Queries which failed on the server are repeated in the browser. Always handle `error` on the page.
- Call APIs which need credentials in an api route, see [environment variables](./development.md#environment-variables).

## Tools

In development, the button at the bottom left opens the
[devtools](https://tanstack.com/query/latest/docs/framework/vue/devtools), which show the queries and their data. They
are not part of the build.

The [lint rules](../config/oxlint/vue-query.ts) report queries which are defined without `queryOptions()`, and keys which
lack something that the query uses.

## Tests

The page in [`e2e/lib/vue-query-page.ts`](../e2e/lib/vue-query-page.ts) only exists in the build for the
[end-to-end tests](./testing.md). They check that data from the server is kept, and not shared between requests.

## Remove

Run `pnpm run feature remove vue-query`, see
[optional features](./integrations.md#add-and-remove). First replace the queries of the app.
