# Tracing

[`server/utils/tracing.ts`](../server/utils/tracing.ts) traces requests with
[OpenTelemetry](https://opentelemetry.io), and sends the traces over OTLP with http to the collector in
`OTEL_EXPORTER_OTLP_ENDPOINT`. Without that variable, the app is not traced.

A trace has spans for the request, for rendering a page, for `useAsyncData`, for api routes, including those a
page requests itself, and for `fetch` to other services. Requests of the health checks are not traced.
[Log records](./logging.md) of a request include its `trace_id`.

## Deployments

The [Docker image](../Dockerfile) sends traces to the collector of the ACDH cluster by default, and they show
up in [SigNoz](https://signoz.logcluster.acdh-dev.oeaw.ac.at) with the name of the repository as service name,
which ends in `-development` for the `development` environment.

To use another collector, set the GitHub variable `K8S_SECRET_OTEL_EXPORTER_OTLP_ENDPOINT`. To disable
tracing, remove `OTEL_EXPORTER_OTLP_ENDPOINT` from the `Dockerfile`.

Spans are sent every five seconds, and when the server stops.

## Local development

Start [Jaeger](https://www.jaegertracing.io), one of the [local services](./development.md#local-services), and uncomment the OpenTelemetry variables in `.env.local`. Traces
are shown on <http://localhost:16686>.

```bash
docker compose up --detach jaeger
```

## Add spans

Use the OpenTelemetry API to trace other operations, like database queries. The span is a child of the
active one:

```ts
import { trace } from "@opentelemetry/api";

const result = await trace.getTracer("app").startActiveSpan("load records", async (span) => {
	try {
		return await loadRecords();
	} finally {
		span.end();
	}
});
```

Urls of requests to other services are recorded with their search params, so don't put secrets in them.

## Remove

To only disable tracing, see [Deployments](#deployments). To remove the code:

1. Delete `server/plugins/tracing.ts`, `server/utils/tracing.ts`, `app/plugins/tracing.server.ts`,
   `e2e/tests/app/tracing.test.ts` and this page.
2. Remove `tracingChannel` from `nuxt.config.ts`, and the `@opentelemetry/*` packages from `package.json`.
3. Remove `getTraceContext()` from `server/utils/log.ts`, and its test from `tests/log.test.ts`.
4. Remove the `OTEL_*` variables from the `Dockerfile`, `.env.local.example` and `e2e/lib/environment.ts`,
   `otel_service_name` and `OTEL_SERVICE_NAME` from `.github/workflows/build-deploy.yaml`, and the collector from
   `e2e/lib/stand-in-server.ts`.
5. Remove `jaeger` from `compose.yaml`, or delete the file and the section about local services in
   `docs/development.md` when there are no other services.
6. Remove tracing from the other documentation, and delete the GitHub variable
   `K8S_SECRET_OTEL_EXPORTER_OTLP_ENDPOINT`, if it is set.
