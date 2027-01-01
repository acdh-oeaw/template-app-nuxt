import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mock, test } from "node:test";

import { trace } from "@opentelemetry/api";

import { createLogger } from "#/server/utils/log.ts";

type Logger = ReturnType<typeof createLogger>;

/** Returns the records that the callback logs. */
function capture(
	callback: (logger: Logger) => void,
	level?: "debug" | "warn",
): Array<Record<string, unknown>> {
	const records: Array<Record<string, unknown>> = [];

	callback(
		createLogger({
			level,
			write(line) {
				records.push(JSON.parse(line) as Record<string, unknown>);
			},
		}),
	);

	return records;
}

function log(fields: Record<string, unknown>): Record<string, unknown> {
	const [record] = capture((logger) => {
		logger.error(fields, "Failed");
	});
	assert.ok(record);

	return record;
}

void test("redacts credentials at any depth", () => {
	const credentials = {
		Authorization: "secret",
		"set-cookie": "secret",
		apiKey: "secret",
		cookie: "secret",
		password: "secret",
		token: "secret",
		"x-api-key": "secret",
	};
	const record = log({
		...credentials,
		a: [{ b: credentials }],
		request: new Request("https://example.com/api?q=1", {
			headers: { authorization: "secret", accept: "text/html" },
		}),
		response: new Response(null, { status: 404, headers: { "set-cookie": "secret" } }),
	});

	assert.doesNotMatch(JSON.stringify(record), /"secret"/);
	assert.partialDeepStrictEqual(record, {
		password: "[redacted]",
		request: {
			method: "GET",
			url: "https://example.com/api?q=1",
			headers: { authorization: "[redacted]", accept: "text/html" },
		},
		response: { status: 404, headers: { "set-cookie": "[redacted]" } },
	});
});

void test("keeps fields with names similar to credentials", () => {
	const fields = { tokenCount: 1, nextPageToken: "abc", hasPassword: true, secretary: "Ada" };

	assert.partialDeepStrictEqual(log(fields), fields);
});

void test("keeps error details, causes and aggregated errors", () => {
	const inner = Object.assign(new TypeError("Inner"), { code: "ECONNREFUSED", password: "secret" });
	const { err } = log({ err: new AggregateError([inner], "Outer", { cause: inner }) });
	const expected = {
		type: "TypeError",
		message: "Inner",
		code: "ECONNREFUSED",
		password: "[redacted]",
	};

	assert.partialDeepStrictEqual(err, {
		type: "AggregateError",
		message: "Outer",
		cause: expected,
		errors: [expected],
	});
	assert.match((err as { stack: string }).stack, /log\.test\.ts/);
});

void test("logs the other fields when a field cannot be read", () => {
	const err = Object.defineProperty(new Error("Original"), "broken", {
		enumerable: true,
		get() {
			throw new Error("Getter");
		},
	});

	assert.partialDeepStrictEqual(log({ id: 1, err }), {
		id: 1,
		err: { message: "Original", broken: "[unserializable]" },
	});
});

void test("logs circular references, bigints, dates and urls", () => {
	const node: Record<string, unknown> = { id: 1n };
	node.self = node;

	assert.partialDeepStrictEqual(
		log({ node, date: new Date(0), url: new URL("https://example.com/") }),
		{
			node: { id: "1", self: "[circular]" },
			date: "1970-01-01T00:00:00.000Z",
			url: "https://example.com/",
		},
	);
});

void test("filters by level, and adds the fields of child loggers", () => {
	const records = capture((logger) => {
		const child = logger
			.child({ requestId: "abc", password: "secret" })
			.child({ component: "api" });
		child.info("Info");
		child.warn({ id: 1 }, "Warn");
		logger.error("Error");
	}, "warn");

	assert.equal(records.length, 2);
	assert.partialDeepStrictEqual(records, [
		{
			level: "warn",
			requestId: "abc",
			password: "[redacted]",
			component: "api",
			id: 1,
			msg: "Warn",
		},
		{ level: "error", msg: "Error" },
	]);
	assert.equal("requestId" in (records[1] ?? {}), false);
});

/** Otherwise, the failed write is an uncaught exception, which is logged, and fails again. */
void test("ignores a closed stdout", { timeout: 10_000 }, async () => {
	const script = `
		import { logger } from "#/server/utils/log.ts";
		const interval = setInterval(() => logger.info("line"), 10);
		setTimeout(() => clearInterval(interval), 500);
	`;
	const child = spawn(process.execPath, ["--input-type=module", "--eval", script], {
		stdio: ["ignore", "pipe", "pipe"],
	});
	let errors = "";
	child.stderr.on("data", (chunk: Buffer) => {
		errors += chunk.toString();
	});
	child.stdout.once("data", () => {
		child.stdout.destroy();
	});
	const [code] = (await once(child, "close")) as [number | null];

	assert.equal(errors, "");
	assert.equal(code, 0);
});

void test("adds the active span to records", () => {
	const span = trace.wrapSpanContext({
		traceId: "0af7651916cd43dd8448eb211c80319c",
		spanId: "b7ad6b7169203331",
		traceFlags: 1,
	});
	const getActiveSpan = mock.method(trace, "getActiveSpan", () => span);
	const record = log({});
	getActiveSpan.mock.restore();

	assert.equal(record.trace_id, "0af7651916cd43dd8448eb211c80319c");
	assert.equal(record.span_id, "b7ad6b7169203331");
	assert.equal(record.trace_flags, "01");
	assert.equal("trace_id" in log({}), false);
});
