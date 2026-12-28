import { AsyncLocalStorage } from "node:async_hooks";
import { tracingChannel } from "node:diagnostics_channel";

import {
	context,
	type Context,
	type ContextManager,
	type Exception,
	propagation,
	ROOT_CONTEXT,
	type Span,
	SpanKind,
	SpanStatusCode,
	trace,
} from "@opentelemetry/api";
import { suppressTracing, W3CTraceContextPropagator } from "@opentelemetry/core";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-proto";
import { UndiciInstrumentation } from "@opentelemetry/instrumentation-undici";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchSpanProcessor, TracerProvider } from "@opentelemetry/sdk-trace";

import { healthCheckPaths } from "#/server/utils/health-check-paths.ts";

/** Holds the active span. Diagnostics channels set it directly, which needs access to the storage. */
const storage = new AsyncLocalStorage<Context>();

const contextManager: ContextManager = {
	active() {
		return storage.getStore() ?? ROOT_CONTEXT;
	},
	with(activeContext, fn, thisArg, ...args) {
		return storage.run(activeContext, () => Reflect.apply(fn, thisArg, args));
	},
	bind(activeContext, target) {
		if (typeof target !== "function") {
			return target;
		}

		return ((...args: Array<unknown>) =>
			storage.run(
				activeContext,
				() => Reflect.apply(target, undefined, args) as unknown,
			)) as typeof target;
	},
	enable() {
		return this;
	},
	disable() {
		storage.disable();
		return this;
	},
};

interface ChannelMessage {
	error?: unknown;
	result?: unknown;
}

interface ServerMessage extends ChannelMessage {
	request: Request;
}

interface RequestContext {
	matchedRoute?: { route?: string };
	/** Set by `app/plugins/tracing.server.ts`. */
	pageRoute?: string;
}

/** The route of the Nuxt renderer, which handles all pages. */
const rendererRoute = "/**";

interface HandlerMessage extends ChannelMessage {
	event: { context: RequestContext };
	type: "middleware" | "route";
}

interface DataMessage extends ChannelMessage {
	key: string;
}

/**
 * Creates a span for each operation which is published to a channel, and makes it the active span
 * for everything the operation does.
 */
function traceChannel<T extends ChannelMessage>(
	name: string,
	start: (message: T, parent: Context) => Context | Span,
	end?: (message: T, span: Span) => void,
): void {
	const channel = tracingChannel<unknown, T>(name);
	const spans = new WeakMap<T, Span>();

	channel.start.bindStore(storage, (message) => {
		const parent = context.active();
		const result = start(message, parent);

		if (!("spanContext" in result)) {
			return result;
		}

		spans.set(message, result);

		return trace.setSpan(parent, result);
	});

	function finish(message: T): void {
		const span = spans.get(message);

		if (span == null) {
			return;
		}

		spans.delete(message);
		end?.(message, span);

		if (message.error != null && !isClientError(message.error)) {
			span.recordException(message.error as Exception);
			span.setStatus({ code: SpanStatusCode.ERROR });
		}

		span.end();
	}

	channel.asyncEnd.subscribe((message) => {
		finish(message as T);
	});
	/** Synchronous errors never reach `asyncEnd`. */
	channel.end.subscribe((message) => {
		if ((message as T).error != null) {
			finish(message as T);
		}
	});
}

function isClientError(error: unknown): boolean {
	return (
		typeof error === "object" &&
		error != null &&
		"status" in error &&
		typeof error.status === "number" &&
		error.status < 500
	);
}

function startServerSpan({ request }: ServerMessage): Context | Span {
	const url = new URL(request.url);

	if (healthCheckPaths.has(url.pathname)) {
		return suppressTracing(ROOT_CONTEXT);
	}

	const parent = propagation.extract(ROOT_CONTEXT, request.headers, {
		get: (headers, key) => headers.get(key) ?? undefined,
		keys: (headers) => [...headers.keys()],
	});

	return tracer().startSpan(
		request.method,
		{
			kind: SpanKind.SERVER,
			attributes: {
				"http.request.method": request.method,
				"url.path": url.pathname,
				"url.scheme": url.protocol.slice(0, -1),
			},
		},
		parent,
	);
}

function tracer() {
	return trace.getTracer("app");
}

/**
 * Sends traces to the collector in `OTEL_EXPORTER_OTLP_ENDPOINT`, which the exporter reads itself.
 *
 * @returns A function which sends the remaining spans, and stops tracing.
 */
export function registerTracing(serviceName: string): () => Promise<void> {
	const provider = new TracerProvider({
		resource: resourceFromAttributes({
			"service.name": serviceName,
		}),
		spanProcessors: [new BatchSpanProcessor({ exporter: new OTLPTraceExporter() })],
	});

	context.setGlobalContextManager(contextManager);
	propagation.setGlobalPropagator(new W3CTraceContextPropagator());
	trace.setGlobalTracerProvider(provider);

	/** Traces `fetch`, but not outside of requests. */
	new UndiciInstrumentation({ requireParentforSpans: true }).enable();

	traceChannel<ServerMessage>("srvx.request", startServerSpan, ({ request, result }, span) => {
		const requestContext = (request as { context?: RequestContext }).context;
		const matchedRoute = requestContext?.matchedRoute?.route;
		const route = matchedRoute === rendererRoute ? requestContext?.pageRoute : matchedRoute;

		if (route != null) {
			span.updateName(`${request.method} ${route}`);
			span.setAttribute("http.route", route);
		}

		if (typeof result === "object" && result != null && "status" in result) {
			const status = Number(result.status);

			span.setAttribute("http.response.status_code", status);

			if (status >= 500) {
				span.setStatus({ code: SpanStatusCode.ERROR });
			}
		}
	});

	traceChannel<HandlerMessage>("h3.request", ({ event, type }, parent) => {
		if (type === "middleware") {
			return parent;
		}

		const route = event.context.matchedRoute?.route;

		if (route == null || route === rendererRoute) {
			return tracer().startSpan("render page", {}, parent);
		}

		return tracer().startSpan(`handler ${route}`, { attributes: { "http.route": route } }, parent);
	});

	traceChannel<DataMessage>("nuxt.data", ({ key }, parent) =>
		tracer().startSpan("useAsyncData", { attributes: { "nuxt.data.key": key } }, parent),
	);

	return () => provider.shutdown();
}
