const censor = "[Redacted]";

/** Names to redact only when they match exactly, normalized to lowercase without `-` and `_`. */
const sensitiveNames = new Set(["headers", "session", "pwd"]);

/**
 * Redacts every name which includes one of these, like `dbPassword`, `x-auth-token` or
 * `set-cookie`.
 */
const sensitiveNameParts = [
	"apikey",
	"authorization",
	"cookie",
	"credential",
	"jwt",
	"passphrase",
	"passwd",
	"password",
	"privatekey",
	"secret",
	"sessionid",
	"token",
];

/** Objects like sockets refer to large parts of the process. */
const maxDepth = 16;

function isSensitiveName(name: string): boolean {
	const normalized = name.toLowerCase().replaceAll(/[-_]/g, "");
	return (
		sensitiveNames.has(normalized) || sensitiveNameParts.some((part) => normalized.includes(part))
	);
}

/**
 * Removes credentials, query and fragment from urls, also when they are part of a longer text.
 * Other credentials in text cannot be detected, so never include them in error messages.
 */
export function sanitizeText(text: string): string {
	return text
		.replaceAll(/:\/\/[^\s"<>`/?#]*@/g, "://")
		.replaceAll(/(:\/\/[^\s"<>`?#]*)[?#][^\s"<>`]*/g, "$1")
		.replace(/^(\/[^\s?#]*)[?#]\S*$/, "$1");
}

export function serializeRequest(request: Request) {
	return { method: request.method, url: new URL(request.url).pathname };
}

function getErrorType(error: Error): string {
	/** Subclasses often don't set `name`. */
	return error.name === "Error" ? error.constructor.name : error.name;
}

function sanitizeValue(value: unknown, ancestors: Array<object>): unknown {
	if (typeof value === "string") return sanitizeText(value);
	if (typeof value === "function") return undefined;
	if (typeof value === "bigint") return value.toString();
	if (value === null || typeof value !== "object") return value;
	if (value instanceof Headers) return censor;
	if (value instanceof Request) return serializeRequest(value);
	if (value instanceof Response) return { statusCode: value.status };
	if (value instanceof URL) return value.pathname;
	if (value instanceof Date) return value.toJSON();
	if (ancestors.includes(value)) return "[Circular]";
	if (ancestors.length >= maxDepth) return "[Truncated]";

	const path = [...ancestors, value];

	if (Array.isArray(value)) return Array.from(value, (item) => sanitizeValue(item, path));

	if (value instanceof Error) {
		return {
			...sanitizeFields(value, path),
			/** These are not enumerable. */
			type: getErrorType(value),
			message: sanitizeText(value.message),
			stack: sanitizeValue(value.stack, path),
			cause: sanitizeValue(value.cause, path),
			errors: "errors" in value ? sanitizeValue(value.errors, path) : undefined,
		};
	}

	const prototype: unknown = Object.getPrototypeOf(value);
	if (prototype !== Object.prototype && prototype !== null) return "[Object]";

	return sanitizeFields(value, path);
}

function sanitizeFields(value: object, path: Array<object>): Record<string, unknown> {
	const fields: Record<string, unknown> = Object.create(null);
	for (const name of Object.keys(value)) {
		/** Checks the name first, to not read the values of sensitive fields. */
		fields[name] = isSensitiveName(name)
			? censor
			: sanitizeValue((value as Record<string, unknown>)[name], path);
	}
	return fields;
}

/**
 * Redacts credentials at any depth, and converts errors and Web API objects to plain objects, which
 * `JSON.stringify()` would write as `{}`.
 */
export function sanitize(value: unknown): unknown {
	return sanitizeValue(value, []);
}
