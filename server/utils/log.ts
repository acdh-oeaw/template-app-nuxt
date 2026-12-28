import { isSpanContextValid, trace } from "@opentelemetry/api";

import { sanitize } from "#/server/utils/sanitize.ts";

type LogFields = Record<string, unknown>;

interface Log {
	(message: string): void;
	(fields: LogFields, message: string): void;
}

const severities = { debug: 20, info: 30, warn: 40, error: 50 };

type Level = keyof typeof severities;

interface Logger extends Record<Level, Log> {
	/** Returns a logger that adds the fields to each record. */
	child: (fields: LogFields) => Logger;
}

interface LoggerOptions {
	level?: Level;
	write?: (line: string) => void;
}

/**
 * Without a listener, writing to a closed stdout is an uncaught exception, which Nitro reports to
 * the `error` hook, which logs it, and fails again.
 */
process.stdout.on("error", () => {
	/** There is nowhere left to log to. */
});

/** Links a record to its trace. The OpenTelemetry collector looks for these names in json logs. */
function getTraceContext(): LogFields {
	const spanContext = trace.getActiveSpan()?.spanContext();

	if (spanContext == null || !isSpanContextValid(spanContext)) {
		return {};
	}

	return {
		trace_id: spanContext.traceId,
		span_id: spanContext.spanId,
		trace_flags: spanContext.traceFlags.toString(16).padStart(2, "0"),
	};
}

function writeToStdout(line: string): void {
	// oxlint-disable-next-line no-console
	console.log(line);
}

/** Writes each record as a line of json. */
export function createLogger(options: LoggerOptions = {}): Logger {
	const { level: minLevel = "info", write = writeToStdout } = options;

	function createChild(bindings: LogFields): Logger {
		function createLog(level: Level): Log {
			return (...args: [message: string] | [fields: LogFields, message: string]) => {
				if (severities[level] < severities[minLevel]) {
					return;
				}

				const [fields, message] = args.length === 1 ? [{}, args[0]] : args;

				write(
					JSON.stringify({
						...bindings,
						...sanitize(fields),
						...getTraceContext(),
						level,
						time: new Date().toISOString(),
						msg: message,
					}),
				);
			};
		}

		return {
			debug: createLog("debug"),
			info: createLog("info"),
			warn: createLog("warn"),
			error: createLog("error"),
			child(fields) {
				return createChild({ ...bindings, ...sanitize(fields) });
			},
		};
	}

	return createChild({});
}

export const logger = createLogger();
