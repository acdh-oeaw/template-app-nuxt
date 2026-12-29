# Optional integrations for ACDH apps

Use these recipes to extend an existing app. Start with one real page or endpoint, follow the
app's current locale and route conventions, and review the deployment configuration for each
environment. Agents can do this with the
[`template-features` skill](../.agents/skills/template-features/SKILL.md).

The [`.dockerignore`](../.dockerignore) file excludes everything from the Docker build context
except an explicit allowlist. When an integration adds a top-level file or folder the build
needs, such as `content/`, `content.config.ts`, `shared/`, or a build script, add it to the
allowlist. Otherwise local builds succeed while the Docker image is missing it.

## CMS-backed static pages

Use this for editorial pages such as About, Help, or an exhibition introduction. Choose the CMS
with the project team. Confirm its published-content API, supported locales, and how a publish
or unpublish event can trigger a build.

1. Add a build-time script that fetches published entries and validates the fields the app
   consumes. Start with locale, slug, title, description, and body. Use a read-only CMS credential
   from the build environment and generate a snapshot containing only published fields. Pass the
   credential to the build through the build system's secret mechanism.
2. Render the snapshot in a page such as `app/pages/info/[slug].vue`. Use the app's active locale
   for lookup, return 404 for unknown entries, and set the title and description from the entry.
   Prefer structured content that renders through Vue components. If the CMS supplies HTML,
   establish how it is made safe before rendering it with `v-html`.
3. Derive the concrete page URLs once from the snapshot and use them for both
   `nitro.prerender.routes` and the template's `dynamicSitemapPaths` option. For example, a
   bilingual app could publish `/en/info/about` and `/de/info/ueber-uns`. A single-locale app
   would use `/info/about`. Keep navigation labels and other interface strings in the app's
   translation catalog. [Nitro prerendering](https://nitro.build/docs/prerendering)
4. Have the deployment workflow rebuild on publish and unpublish. With the template's Docker
   deployment, Nitro can serve the prerendered pages alongside live routes. Fail the build if
   fetching or validating the snapshot fails so a partial publication cannot deploy.

Verify that the production build contains the expected pages and sitemap entries, drafts are
absent, and an unpublished page disappears after rebuilding. Check the HTML and Nuxt payload for
the published fields. To remove the integration, remove the CMS page routes, build script, and
build trigger, and retire the build credential.

### Nuxt Studio for Git-backed editorial pages

Choose Nuxt Studio when editors want browser-based editing and the project can store its pages
as Markdown in the app repository. Studio requires Nuxt Content.
Its production editor publishes to Git, which fits the ACDH workflow that validates and
deploys changes pushed to `main`. Public pages can be prerendered while the Docker deployment
keeps the Nitro routes required for Studio authentication. A static-only host cannot run those
routes. [Nuxt Studio setup](https://nuxt.studio/setup)

1. Add `@nuxt/content` and `nuxt-studio` to the app. Define a page collection and add one
   Markdown page. Allow `content/` and `content.config.ts` in [`.dockerignore`](../.dockerignore). For public pages, call `queryCollection(event, ...)` in a Nitro handler
   and return the published document for the requested locale and slug. Use `useFetch`
   in the page to load the document and render it with `ContentRenderer`. Keep public
   navigation and search queries on the server or generate their data at build time.
   A browser-side Nuxt Content query loads SQLite WASM and a collection dump, even on
   sites that prerender their public pages.
   [Server-side queries](https://content.nuxt.com/docs/utils/query-collection#server-side-usage) ·
   [Browser database](https://content.nuxt.com/docs/advanced/database)
2. Use the published page paths for prerendering and the sitemap. Git is the content source,
   so the build reads the files from the checked-out revision.
3. Configure Studio's Git repository, target branch, and OAuth callback for the deployed
   app. Keep OAuth credentials in server runtime secrets. Check the effective repository and
   branch in the Docker deployment. Decide with the project team whether editors can publish
   straight to the deployment branch or whether content changes must go through review.
   [Nuxt Studio Git providers](https://nuxt.studio/git-providers)
4. If editors need live draft previews, use a separate authenticated preview route.
   Keep browser-side content queries for draft preview on that route. The public handler
   reads the deployed revision and reflects edits after publishing and redeploying.
   Verify that Studio can preview unsaved edits
   on the chosen route before relying on that workflow.
   [Studio draft storage](https://content.nuxt.com/blog/studio-module-alpha)

In a fresh, signed-out browser session, check the Network panel on a direct visit and during
client-side navigation between editorial pages. Exercise any public navigation or search that
uses editorial content. Confirm that these flows request neither SQLite WASM nor the SQL
collection dump. Verify locally that an editor can update a Markdown page. In the deployed
app, verify editor login, a publish to the intended branch, and that CI delivers the edited page. Check whether
non-editors are denied access and whether branch protection supports the chosen workflow. To
remove Studio, remove its module and OAuth configuration. The published Markdown can stay in
Git and continue to render through Nuxt Content.

## OpenAPI with Vue Query

Use this for a project API whose responses the app needs to cache, paginate, or refresh. Identify
the OpenAPI document, the first operation the app will consume, and whether it needs credentials.

1. Keep a pinned copy of the OpenAPI document or a reproducible way to retrieve it. Install
   Hey API's generator at an exact version and add Vue Query as an app dependency.

   ```sh
   pnpm add -D -E @hey-api/openapi-ts
   pnpm add @tanstack/vue-query
   ```

   Add `openapi-ts.config.ts` using the example below.
   Run `pnpm exec openapi-ts` and add that command to `package.json`. If the project commits
   generated code, have CI regenerate it from the pinned spec and check for a diff.
   [Hey API setup](https://heyapi.dev/docs/openapi/typescript/get-started) · [Fetch plugin](https://heyapi.dev/docs/openapi/typescript/clients/fetch)

2. Set the generated client's base URL from Nuxt runtime config. A browser client can call a
   public API that supports the app's origin. For an API that needs a service credential,
   generate its Fetch client, Valibot schemas, and SDK under `server/`. Omit the Vue Query generator for that
   upstream spec, and call the SDK from same-origin `server/api/` handlers. Use Vue Query
   against those handlers in the app. Check authorization in the handler if the operation
   is restricted, and keep request-specific credentials off shared client instances.
3. Register `VueQueryPlugin` in an `app/plugins/` Nuxt plugin. Create the `QueryClient` inside
   plugin setup so each SSR request gets its own cache. For pages that need server-rendered
   results, prefetch with the same query key, dehydrate the cache into the Nuxt payload, and
   hydrate it on the client. Only include responses the current browser is authorized to see.
   [TanStack Vue Query SSR and Nuxt](https://tanstack.com/query/latest/docs/framework/vue/guides/ssr)
4. Pass Hey API's generated query options to Vue Query when calling a public API. For a
   same-origin handler, define query options near the consuming feature and forward Vue Query's
   cancellation signal to the request. Ensure keys distinguish operation parameters, locale,
   and pagination where they affect the response. For direct SDK calls, use `throwOnError: true`
   or handle and propagate the SDK error explicitly. After a mutation, invalidate affected
   queries. [Hey API's TanStack Query plugin](https://heyapi.dev/docs/openapi/typescript/plugins/tanstack-query) · [Vue Query keys](https://tanstack.com/query/latest/docs/framework/vue/guides/query-keys)

Example `openapi-ts.config.ts` for a public API that the browser can call.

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

The generated SDK uses Valibot for runtime validation. The template already includes
Valibot as an app dependency.
[Hey API Valibot plugin](https://heyapi.dev/docs/openapi/typescript/plugins/valibot)

Verify the generated types and test successful, empty, and failed API responses. Include a
response with a successful HTTP status and an invalid payload to check that validation surfaces
the error. For SSR, test a
direct visit and client navigation, and check that hydration reuses fresh prefetched data. To
remove the integration, remove its queries, handlers, and generated contract. Remove the plugin
and dependencies once no other feature uses them.

## Typesense search

Use Typesense as an index for data the app already publishes. Choose the source dataset, the
fields users need to search or filter, and how updates and deletions reach the index.

1. Keep the collection schema and indexing script with the project. Use stable document IDs and
   store only the fields search needs. Run indexing as a separate job with its own write
   credential. Inspect individual import results before treating a batch as successful. For full
   rebuilds, populate a versioned collection, validate it, and switch a stable alias to it.
   [Typesense collections](https://typesense.org/docs/30.2/api/collections.html) · [Collection aliases](https://typesense.org/docs/30.2/api/collection-alias.html)
2. Add an app endpoint such as `server/api/search.get.ts`. Keep the Typesense host, collection
   alias, and collection-scoped search-only key in server runtime config. In the handler,
   validate query length and pagination, choose which fields can be queried or filtered, apply a
   bounded timeout, and return only the result fields the UI needs. If records have access
   rules, enforce the caller's scope on the server and apply mandatory filters to every search.
   [Typesense access control](https://typesense.org/docs/guide/data-access-control.html) · [Search parameters](https://typesense.org/docs/30.2/api/search.html)
3. Render the search page with the app's normal URL conventions. Put query, filters, and page in
   the URL so searches are shareable. Debounce typing, reset pagination after a query or filter
   change, and show separate empty and error states. If the app uses Vue Query, include the full
   search state in the query key.

Add `x-typesense-api-key` to `redactedNames` in [`sanitize.ts`](../server/utils/sanitize.ts), so that
the key is redacted in logs.

### Run Typesense locally with Docker Compose

Save this example as `compose.typesense.yaml` at the app root. Replace `my-app` with your app's
repository slug. Compose uses that project name to prefix the container and volume names, such
as `my-app-typesense-1` and `my-app_typesense-data`. [Typesense Docker installation](https://typesense.org/docs/guide/install-typesense.html)

```yaml
name: my-app
services:
  typesense:
    image: typesense/typesense:30.2
    ports:
      - "127.0.0.1:8108:8108"
    volumes:
      - typesense-data:/data
    command:
      - --data-dir
      - /data
      - --api-key
      - "${TYPESENSE_API_KEY:?Set a local Typesense bootstrap key}"

volumes:
  typesense-data:
```

Start the service and check that it is ready. If port 8108 is already in use, choose another
host port and update the readiness check and local app URL to match.

```sh
export TYPESENSE_API_KEY="$(openssl rand -hex 32)"
docker compose -f compose.typesense.yaml up -d
curl --fail --silent --show-error http://127.0.0.1:8108/health
```

A ready server returns `{"ok":true}`. If it is still starting, check
`docker compose -f compose.typesense.yaml logs typesense` and retry the health request.

Use the bootstrap key to create the local collection and its search-only key. Point the app's
server runtime config at `http://127.0.0.1:8108` and use the search-only key there. For a Nuxt
service in the same Compose project, use `http://typesense:8108` as the endpoint. Use local
credentials for this instance and keep them out of version control.

Stop the service with `docker compose -f compose.typesense.yaml down`. The named volume
preserves the local index for the next run. Keep the bootstrap key in your local environment
when restarting the container.

Verify with a small test collection covering a known hit, a filter, pagination, and a deleted
record. Test a Typesense outage and confirm search credentials stay server-side. To remove search,
remove the page, endpoint, and index job. Revoke their keys when they are no longer used.

## Vitest and Nuxt Test Utils

Add this when the app needs component or composable tests that exercise Nuxt composables,
plugins, or injections. Keep the existing unit tests, which run with the Node.js test runner, and the
Playwright tests in their respective runners. [Nuxt testing guide](https://nuxt.com/docs/4.x/getting-started/testing)

Install the runtime testing dependencies.

```sh
pnpm add -D vitest @nuxt/test-utils @vue/test-utils happy-dom
```

Create `vitest.config.ts` at the app root. The include pattern keeps these tests separate
from the Node and Playwright suites.

```ts
import { defineVitestProject } from "@nuxt/test-utils/config";
import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		projects: [
			await defineVitestProject({
				test: {
					name: "nuxt",
					include: ["tests/nuxt/**/*.test.ts"],
					environment: "nuxt",
				},
			}),
		],
	},
});
```

Add `"test:nuxt": "vitest run"` to `package.json`. Nuxt Test Utils loads `.env.test` by
default. For local runs, use the public test defaults in `.env.local.example` as a starting
point for `.env.test`, or supply the required variables in the shell. In CI, run
`pnpm run test:nuxt` in the validation job that already supplies the template's test
environment variables. The Nuxt DevTools integration is optional. Add
`@nuxt/test-utils/module` to `nuxt.config.ts` if you want it.

Start with a test in `tests/nuxt/` that uses `mountSuspended` from
`@nuxt/test-utils/runtime` to mount a component that depends on Nuxt, then assert behavior
visible to the user. Run `pnpm run test:nuxt` and `pnpm run types:check`. Run `pnpm test`
to confirm the existing Node suite still works.

To remove the integration, remove the Nuxt runtime tests, Vitest config, package script,
and CI step. Remove the optional DevTools module entry if present and uninstall any of
the test dependencies that other suites do not use.
