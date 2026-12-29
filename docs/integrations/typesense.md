# Typesense

For search in data which the app publishes, with [Typesense](https://typesense.org/docs/). The browser searches
through an api route, so the key stays on the server.

## Add

1. Add the schema of the collection and a script which indexes the data. Use stable ids, and only include fields
   which the search needs. Run it as a separate job with its own key. Check the result of each document, because
   an import can succeed in part. To rebuild the index without downtime, fill a new
   [collection](https://typesense.org/docs/30.2/api/collections.html), and switch an
   [alias](https://typesense.org/docs/30.2/api/collection-alias.html) to it.
2. Add the host, the alias and a
   [search-only key](https://typesense.org/docs/guide/data-access-control.html) for the collection as
   [private runtime settings](../development.md#private-runtime-settings). Add `x-typesense-api-key` to
   `redactedNames` in [`sanitize.ts`](../../server/utils/sanitize.ts), so that the key does not end up in logs.
3. Add an api route like `server/api/search.get.ts`. Validate the query and the page, set a timeout, and decide
   there which fields can be [searched and filtered](https://typesense.org/docs/30.2/api/search.html), and which
   are returned. If not everyone may see all records, always add a filter for what the user may see.
4. Add the search page. Keep the query, filters and page in the url, so that searches can be shared. Debounce
   typing, go back to the first page when the query changes, and tell empty results apart from errors.

## Run Typesense locally

Save this as `compose.typesense.yaml`, and replace `my-app` with the name of the repository, which keeps the
containers and data of different apps apart:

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

Start it, and check that it responds with `{"ok":true}`, which can take a few seconds:

```bash
export TYPESENSE_API_KEY="$(openssl rand -hex 32)"
docker compose -f compose.typesense.yaml up -d
curl --fail --silent --show-error http://127.0.0.1:8108/health
```

Use this key to create the collection and a search-only key for the app, and keep it for the next start.
`docker compose -f compose.typesense.yaml down` stops Typesense, and keeps the data.

## Verify

- Test with a small collection: a known result, a filter, the second page, and a deleted record.
- The search page shows an error when Typesense is down.
- The key is not in responses, the payload or logs.

## Remove

Remove the page, the api route, the runtime settings and the indexing job, and revoke the keys.
