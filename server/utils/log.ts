const levels = { debug: 20, info: 30, warn: 40, error: 50 };
type Level = keyof typeof levels;
type Fields = Record<string, unknown>;
type LogMethod = (
	entry: string | Fields | Error | Request | Response | Headers | URL,
	message?: string,
) => void;
type Logger = Record<Level, LogMethod> & { child(bindings: Fields): Logger };

function serializeError(error: unknown) {
	if (error instanceof TypeError) return { type: "TypeError" };
	if (error instanceof RangeError) return { type: "RangeError" };
	if (error instanceof SyntaxError) return { type: "SyntaxError" };
	return { type: "Error" };
}

export function serializeRequest(request: Request) {
	return { method: request.method, url: new URL(request.url).pathname };
}

const sensitiveKeys = new Set([
	"headers",
	"authorization",
	"proxyauthorization",
	"cookie",
	"setcookie",
	"xapikey",
	"password",
	"token",
	"secret",
	"apikey",
	"accesstoken",
	"refreshtoken",
	"idtoken",
	"clientsecret",
]);

function sanitize(value: unknown, seen = new WeakSet<object>(), depth = 0): unknown {
	if (typeof value === "function") return undefined;
	if (typeof value === "bigint") return value.toString();
	if (value === null || typeof value !== "object") return value;
	if (value instanceof Error) return serializeError(value);
	if (value instanceof Headers) return "[Redacted]";
	if (value instanceof Request) return serializeRequest(value);
	if (value instanceof Response) return { statusCode: value.status };
	if (value instanceof URL) return value.pathname;
	if (seen.has(value)) return "[Circular]";
	if (depth >= 16) return "[Truncated]";
	seen.add(value);
	try {
		if (Array.isArray(value)) return Array.from(value, (item) => sanitize(item, seen, depth + 1));
		const prototype: unknown = Object.getPrototypeOf(value);
		if (prototype !== Object.prototype && prototype !== null) return "[Object]";
		const fields: Fields = Object.create(null);
		const record = value as Fields;
		for (const key of Object.keys(record)) {
			const normalized = key.toLowerCase().replaceAll(/[-_]/g, "");
			if (sensitiveKeys.has(normalized)) fields[key] = "[Redacted]";
			else if (key === "err") fields[key] = serializeError(record[key]);
			else fields[key] = sanitize(record[key], seen, depth + 1);
		}
		return fields;
	} finally {
		seen.delete(value);
	}
}

function logFields(entry: Parameters<LogMethod>[0]): Fields {
	try {
		if (typeof entry === "string") return { msg: entry };
		if (entry instanceof Error) return { err: serializeError(entry) };
		const value = sanitize(entry);
		return typeof value === "object" && value !== null ? (value as Fields) : { value };
	} catch {
		return { msg: "Unable to serialize log entry" };
	}
}

function writeLine(line: string) {
	if (typeof process !== "undefined" && process.stdout?.write) {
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
				if (message !== undefined) fields.msg = message;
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
