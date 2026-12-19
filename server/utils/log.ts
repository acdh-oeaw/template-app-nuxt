import { sanitize, sanitizeText, serializeRequest } from "./sanitize.ts";

const levels = { debug: 20, info: 30, warn: 40, error: 50 };
type Level = keyof typeof levels;
type Fields = Record<string, unknown>;
type LogMethod = (
	entry: string | Fields | Error | Request | Response | Headers | URL,
	message?: string,
) => void;
type Logger = Record<Level, LogMethod> & { child(bindings: Fields): Logger };

function logFields(entry: Parameters<LogMethod>[0]): Fields {
	try {
		if (typeof entry === "string") return { msg: sanitizeText(entry) };
		if (entry instanceof Error) return { err: sanitize(entry) };
		const value = sanitize(entry);
		return typeof value === "object" && value !== null ? (value as Fields) : { value };
	} catch {
		return { msg: "Unable to serialize log entry" };
	}
}

let isListening = false;
let isClosed = false;

function writeLine(line: string) {
	if (isClosed) return;
	if (typeof process !== "undefined" && process.stdout?.write) {
		if (!isListening) {
			isListening = true;
			/**
			 * Without a listener, a failed write is an uncaught exception, which Nitro reports to the
			 * `error` hook, which logs it, and fails again.
			 */
			process.stdout.on?.("error", (error: NodeJS.ErrnoException) => {
				if (error.code === "EPIPE") isClosed = true;
			});
		}
		process.stdout.write(line);
	} else {
		console.log(line.trimEnd());
	}
}

interface LoggerOptions {
	level?: Level;
	write?: (line: string) => void;
}

export function createLogger({ level = "info", write = writeLine }: LoggerOptions = {}): Logger {
	const base = {
		pid: typeof process === "undefined" ? undefined : process.pid,
		hostname:
			typeof process === "undefined"
				? undefined
				: process.getBuiltinModule?.("node:os")?.hostname(),
	};
	function withContext(context: Fields): Logger {
		function method(name: Level): LogMethod {
			if (levels[name] < levels[level]) return () => {};
			return (entry, message) => {
				const fields = logFields(entry);
				if (message !== undefined) fields.msg = sanitizeText(message);
				write(
					JSON.stringify({
						...context,
						...fields,
						...base,
						level: levels[name],
						time: Date.now(),
					}) + "\n",
				);
			};
		}
		return {
			debug: method("debug"),
			info: method("info"),
			warn: method("warn"),
			error: method("error"),
			child(bindings) {
				return withContext({ ...context, ...logFields(bindings) });
			},
		};
	}
	return withContext({});
}

export const logger = createLogger();

function getStatusCode(error: Error): number {
	const status = "status" in error ? error.status : undefined;

	return typeof status === "number" ? status : 500;
}

export function logError(log: Logger, error: Error, request?: Request) {
	/** Client errors, e.g. 404s, are already logged as responses. */
	if (getStatusCode(error) < 500) {
		return;
	}

	log.error(
		{
			err: error,
			statusCode: getStatusCode(error),
			req: request == null ? undefined : serializeRequest(request),
		},
		"Request failed",
	);
}
