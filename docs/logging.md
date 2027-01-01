# Logging

Log in server code with `logger` from [`server/utils/log.ts`](../server/utils/log.ts), not with `console`.
Log values as fields instead of in the message, so that logs can be filtered by them, and errors as
`err`, which includes their `cause`:

```ts
logger.warn({ id }, "Record not found");
logger.error({ err: error }, "Failed to load record");
```

`logger.child({ id })` returns a logger which adds the fields to each record.

Each record is one line of JSON on stdout. In production, [`server/plugins/log.ts`](../server/plugins/log.ts)
logs every request, except for successful health checks, and every error which leads to a 5xx response,
so there is no need to log an error which is rethrown. Urls are logged with their search params, so
don't put secrets in them.

## Credentials

When adding a secret which could end up in a log record, like a field or header with a token, add its
name in lowercase to `redactedNames` in [`sanitize.ts`](../server/utils/sanitize.ts). It matches whole
names, in any case and at any depth, so `password` does not cover `dbPassword`.

## Read logs of deployments

The ACDH cluster collects the output of all containers in
[SigNoz](https://signoz.logcluster.acdh-dev.oeaw.ac.at), which also keeps the logs of pods which no longer
exist. Filter by the namespace in `KUBE_NAMESPACE`, and the name of the deployment, which is `frontend` for
production, and `frontend-development` for development:

```
resource.k8s.namespace.name = 'my-app' AND resource.k8s.deployment.name = 'frontend'
```

Add `AND severity_text = 'error'` to only get errors.

Scripts and agents can use the [logs API](https://signoz.io/docs/logs-management/logs-api/overview/) with
the key of a service account with the read-only role `signoz-viewer`, which a SigNoz admin can create. Keep the
key in `SIGNOZ_API_KEY` in your shell, not in the repository. This returns the latest 100 records of the last
hour:

```bash
end=$(($(date +%s) * 1000))
start=$((end - 60 * 60 * 1000))

curl --silent --fail-with-body https://signoz.logcluster.acdh-dev.oeaw.ac.at/api/v5/query_range \
  --header "SIGNOZ-API-KEY: $SIGNOZ_API_KEY" \
  --header "Content-Type: application/json" \
  --data @- <<EOT | jq --raw-output '.data.data.results[0].rows[] | [.timestamp, .data.body] | @tsv'
{
  "start": $start,
  "end": $end,
  "requestType": "raw",
  "compositeQuery": {
    "queries": [
      {
        "type": "builder_query",
        "spec": {
          "name": "A",
          "signal": "logs",
          "filter": {
            "expression": "resource.k8s.namespace.name = 'my-app' AND resource.k8s.deployment.name = 'frontend'"
          },
          "order": [{ "key": { "name": "timestamp" }, "direction": "desc" }],
          "limit": 100,
          "offset": 0
        }
      }
    ]
  }
}
EOT
```
