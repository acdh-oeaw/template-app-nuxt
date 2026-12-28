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

Start [Jaeger](https://www.jaegertracing.io), and uncomment the OpenTelemetry variables in `.env.local`. Traces
are shown on <http://localhost:16686>.

```bash
docker run --rm -p 16686:16686 -p 4318:4318 jaegertracing/jaeger:2.23.0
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
