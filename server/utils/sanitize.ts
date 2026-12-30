/**
 * Names of fields and headers with credentials, in lowercase. Only matches whole names, so add
 * those of each secret which the app uses.
 */
const redactedNames = new Set([
	"apikey",
	"authorization",
	"cookie",
	"password",
	"set-cookie",
	"token",
	"x-api-key",
]);

const censor = "[redacted]";

/**
 * For values that throw when they are read, like a getter, so that logging does not hide the
 * original error.
 */
const unserializable = "[unserializable]";

/** Objects like sockets refer to large parts of the process. */
const maxDepth = 8;

function hasToJson(value: object): value is { toJSON: () => unknown } {
	return "toJSON" in value && typeof value.toJSON === "function";
}

/** Does not read the values of redacted fields. */
function readFields(value: object): Record<string, unknown> {
	const fields: Record<string, unknown> = {};

	for (const name of Object.keys(value)) {
		try {
			fields[name] = redactedNames.has(name.toLowerCase())
				? censor
				: (value as Record<string, unknown>)[name];
		} catch {
			fields[name] = unserializable;
		}
	}

	return fields;
}

/** Returns the fields to log for objects whose own properties don't include them. */
function unwrap(value: object): unknown {
	// oxlint-disable-next-line unicorn/no-instanceof-builtins -- `Error.isError()` is not in the configured `lib`.
	if (value instanceof Error) {
		/** These are not enumerable. */
		return {
			...readFields(value),
			type: value.name,
			message: value.message,
			stack: value.stack,
			cause: value.cause,
			errors: "errors" in value ? value.errors : undefined,
		};
	}

	if (value instanceof Headers) {
		return Object.fromEntries(value);
	}

	if (value instanceof Request) {
		return { method: value.method, url: value.url, headers: value.headers };
	}

	if (value instanceof Response) {
		return { status: value.status, url: value.url, headers: value.headers };
	}

	if (hasToJson(value)) {
		return value.toJSON();
	}

	return value;
}

function sanitizeValue(value: unknown, ancestors: Array<object>): unknown {
	if (typeof value === "bigint") {
		return String(value);
	}

	if (typeof value !== "object" || value == null) {
		return value;
	}

	if (ancestors.includes(value)) {
		return "[circular]";
	}

	if (ancestors.length > maxDepth) {
		return "[truncated]";
	}

	let unwrapped: unknown;

	try {
		unwrapped = unwrap(value);
	} catch {
		return unserializable;
	}

	if (typeof unwrapped !== "object" || unwrapped == null) {
		return typeof unwrapped === "bigint" ? String(unwrapped) : unwrapped;
	}

	const path = [...ancestors, value];

	if (Array.isArray(unwrapped)) {
		return unwrapped.map((item) => sanitizeValue(item, path));
	}

	return sanitizeFields(unwrapped, path);
}

function sanitizeFields(fields: object, path: Array<object>): Record<string, unknown> {
	return Object.fromEntries(
		Object.entries(readFields(fields)).map(([name, value]) => [name, sanitizeValue(value, path)]),
	);
}

/**
 * Redacts credentials at any depth, and converts errors, headers, requests and responses to plain
 * objects, which `JSON.stringify()` would write as `{}`. Does not change text, like urls or error
 * messages.
 */
export function sanitize(record: object): Record<string, unknown> {
	return sanitizeFields(record, [record]);
}
