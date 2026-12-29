# OpenAPI with Vue Query

For an API with an OpenAPI document, whose responses the app needs to cache, paginate or refresh.
[Hey API](https://heyapi.dev/docs/openapi/typescript/get-started) generates the client, and
[Vue Query](https://tanstack.com/query/latest/docs/framework/vue/overview) caches the responses.

## Add

1. Install the packages. The generator is pinned, because its output can change with each version:

   ```bash
   pnpm add -D -E @hey-api/openapi-ts
   pnpm add @tanstack/vue-query
   ```

2. Add the OpenAPI document to the repository, and create `openapi-ts.config.ts`:

   ```ts
   import { defineConfig } from "@hey-api/openapi-ts";

   export default defineConfig({
   	input: "./openapi.yaml",
   	output: "./app/api/generated",
   	plugins: [
   		"@hey-api/client-fetch",
   		"valibot",
   		{ name: "@hey-api/sdk", validator: true },
   		"@tanstack/vue-query",
   	],
   });
   ```

   Add a script for `openapi-ts` to `package.json`, and run it. When committing the generated code, check in CI
   that it is up to date.

3. Register `VueQueryPlugin` in a plugin in `app/plugins/`. Create the `QueryClient` in the setup function of the
   plugin, so that requests don't share a cache. To render results on the server,
   [transfer the cache](https://tanstack.com/query/latest/docs/framework/vue/guides/ssr) in the Nuxt payload,
   which must only include what the user may see.
4. Set the base url of the client from the config of the app, and use the
   [generated query options](https://heyapi.dev/docs/openapi/typescript/plugins/tanstack-query). In other calls,
   set `throwOnError: true`, because errors are returned by default.

### APIs with credentials

Generate the client to `server/` instead, without the Vue Query plugin, and call it in api routes. Check there
whether the user may do this, and don't set credentials of a user on the shared client. In the app, use Vue
Query with the api routes. Include everything the response depends on in the
[query key](https://tanstack.com/query/latest/docs/framework/vue/guides/query-keys), like the locale and the
page.

## Verify

- Empty and failed responses are handled, and so are successful ones with invalid content, which must fail
  validation.
- With server rendering, the browser does not request the same data again.

## Remove

Remove the queries, api routes, plugin, generated code, OpenAPI document and config, and the packages.
