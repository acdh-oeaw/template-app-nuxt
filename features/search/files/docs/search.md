# Search

The [search page](../app/pages/search.vue) finds documents in [Typesense](https://typesense.org). It is a starting
point, with sample documents. The [api route](../server/api/search.get.ts) searches on the server, so the key does
not get to the browser. Both use [`@acdh-oeaw/typesense-lib`](https://github.com/acdh-oeaw/typesense-lib), whose
readme describes filters, facets and other options.

## Local development

Start Typesense, one of the [local services](./development.md#local-services), and index the documents:

```bash
docker compose up --detach typesense
pnpm run search:index
```

The variables are in `.env.local.example`. The [end-to-end tests](./testing.md) index their own documents, in
[`e2e/lib/search.ts`](../e2e/lib/search.ts), and need Typesense as well. In the container, they start it themselves.

## Documents

[`collection.ts`](../server/search/collection.ts) defines the fields of a document, and which are indexed.
[`search-index.ts`](../scripts/search-index.ts) indexes all documents into a new collection, and then switches
to it, so the search keeps working. Runs must not overlap.

The app and the collection don't change at the same time. When adding a field, index it before deploying code
which needs it. When removing one, deploy first.

If not everyone may see all documents, filter them in the api route, not on the page.

## Deployments

Environments share a Typesense server, so each needs its own collection, and two keys which are limited to it. Ask
an administrator of the server for:

- a key to search, with the action `documents:search`, for the collection
- a key to index, with the actions `collections:list`, `collections:create`, `collections:delete`,
  `documents:import`, `documents:create` and `aliases:upsert`, for the collections `my-app(_[0-9]+)?`. It can also
  switch the search of other apps to another collection, so keep it as safe as an admin key.

Set the [variables and secrets](./deployment.md#variables-and-secrets) on each environment. The app does not need the
key to index:

```bash
gh variable set K8S_SECRET_NUXT_TYPESENSE_URL --env production
gh variable set K8S_SECRET_NUXT_TYPESENSE_COLLECTION --env production
gh secret set K8S_SECRET_NUXT_TYPESENSE_API_KEY --env production
```

Deployments don't index documents. Run `node ./scripts/search-index.ts` with `NUXT_TYPESENSE_URL`,
`NUXT_TYPESENSE_COLLECTION` and `TYPESENSE_INDEX_API_KEY` when the data changes, for example in a scheduled GitHub
workflow.

## Remove

Run `pnpm run feature remove search`, see
[optional features](./integrations.md#add-and-remove). Then update the [snapshots](./testing.md#visual-tests), and revoke the keys.
