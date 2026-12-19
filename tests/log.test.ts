import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { test } from "node:test";

import { createLogger, logError } from "../server/utils/log.ts";
import { serializeRequest } from "../server/utils/sanitize.ts";

void test("logs request context without credentials", () => {
	let output = "";
	const log = createLogger({
		write(line: string) {
			output += line;
		},
	});
	const headers = { authorization: "Bearer sensitive", cookie: "session=sensitive" };
	const request = new Request("https://example.org/path?code=sensitive", { headers });
	assert.deepEqual(serializeRequest(request), { method: "GET", url: "/path" });
	logError(
		log,
		Object.assign(new TypeError("Failed to load", { cause: new Error("Timed out") }), {
			headers,
			status: 503,
			token: "sensitive",
		}),
		request,
	);
	assert.doesNotMatch(output, /sensitive/);
	assert.match(output, /"type":"TypeError","message":"Failed to load"/);
	assert.match(output, /"type":"Error","message":"Timed out"/);
	assert.match(output, /"statusCode":503/);
	assert.match(output, /"url":"\/path"/);
	output = "";
	log.info({ req: { headers }, token: "sensitive", user: { password: "sensitive" } });
	assert.doesNotMatch(output, /sensitive/);
	assert.match(output, /Redacted/);
});

void test("parent and child loggers log errors with explicit messages", () => {
	const lines: Array<string> = [];
	const parent = createLogger({
		write(line: string) {
			lines.push(line);
		},
	});
	const child = parent.child({ requestId: "abc", token: "sensitive" });
	const err = new TypeError("Failed to load");

	for (const log of [parent, child]) {
		log.error(err);
		log.error({ err, req: { headers: { authorization: "sensitive" } } });
		log.error({ err }, "Request failed");
		log.error({ err, msg: "Lookup failed" });
	}
	assert.equal(lines.length, 8);
	for (const [index, line] of lines.entries()) {
		assert.doesNotMatch(line, /sensitive/);
		assert.match(line, /"type":"TypeError","message":"Failed to load"/);
		if (index >= 4) {
			assert.match(line, /"requestId":"abc"/);
			assert.match(line, /"token":"\[Redacted\]"/);
		}
	}
	assert.match(lines.join(""), /Request failed/);
	assert.match(lines.join(""), /Lookup failed/);
});

void test("sanitizes Web API objects in log records and child bindings", () => {
	const lines: Array<string> = [];
	const log = createLogger({
		write(line: string) {
			lines.push(line);
		},
	});
	const headers = new Headers({ authorization: "sensitive", "set-cookie": "sensitive" });
	const url = new URL("https://example.org/path?token=sensitive#sensitive");
	const req = new Request(url, { headers });
	const res = new Response("sensitive", { status: 201, headers });
	const fields = { req, res, other: [headers, url], metadata: Object.fromEntries(headers) };
	log.info(fields);
	log.child({ context: fields }).child({ req, res }).info("child");
	log.child({ id: 1 }).info({ nested: fields });
	for (const line of lines) {
		assert.doesNotMatch(line, /sensitive/);
		assert.match(line, /"req":\{"method":"GET","url":"\/path"\}/);
		assert.match(line, /"res":\{"statusCode":201\}/);
		assert.match(line, /"other":\["\[Redacted\]","\/path"\]/);
	}
	assert.equal(lines.length, 3);
	for (const value of [headers, req, res, url]) log.info(value);
	assert.equal(lines.length, 7);
	assert.doesNotMatch(lines.join(""), /sensitive/);
	assert.equal(res.bodyUsed, false);
});

void test("filters by level and writes one JSON line with inherited context", () => {
	const lines: Array<string> = [];
	const log = createLogger({
		level: "warn",
		write(line) {
			lines.push(line);
		},
	});
	const child = log.child({ requestId: "abc" }).child({ component: "api" });
	child.debug("debug");
	child.info("info");
	child.warn({ level: 0 }, "two\nlines");
	log.error("failed");
	assert.equal(lines.length, 2);
	for (const line of lines) {
		assert.match(line, /^[^\n]+\n$/);
		const record: unknown = JSON.parse(line);
		assert.ok(
			typeof record === "object" &&
				record !== null &&
				"time" in record &&
				typeof record.time === "number",
		);
	}
	const [warning = "", error = ""] = lines;
	assert.match(warning, /"level":40/);
	assert.match(warning, /"requestId":"abc"/);
	assert.match(warning, /"component":"api"/);
	assert.match(error, /"level":50/);
	assert.doesNotMatch(error, /requestId/);
});

void test("handles circular references, bigints and custom JSON methods safely", () => {
	let output = "";
	const log = createLogger({
		level: "debug",
		write(line) {
			output += line;
		},
	});
	const data = {
		id: 42n,
		access_token: "sensitive",
		toJSON() {
			return "sensitive";
		},
	};
	Object.assign(data, { self: data });
	log.debug({ data });
	assert.match(output, /"level":20/);
	assert.match(output, /"id":"42"/);
	assert.match(output, /Circular/);
	assert.doesNotMatch(output, /sensitive/);
});

void test("redacts common credential key variants without reading their values", () => {
	let output = "";
	const log = createLogger({
		write(line) {
			output += line;
		},
	});
	log.child({ client_secret: "sensitive" }).info({
		metadata: [
			{
				"api-key": "sensitive",
				"Access-Token": "sensitive",
				id_token: "sensitive",
				"X-API-Key": "sensitive",
				get authorization() {
					throw new Error("should not read credentials");
				},
				requestId: "abc",
			},
		],
	});
	assert.doesNotMatch(output, /sensitive/);
	assert.match(output, /"requestId":"abc"/);
	assert.equal(output.match(/\[Redacted\]/g)?.length, 6);
});

/** Logs an error, and returns how it is serialized. */
function serialize(err: unknown): Record<string, unknown> {
	let output = "";
	createLogger({
		write(line) {
			output += line;
		},
	}).error({ err });
	return (JSON.parse(output) as { err: Record<string, unknown> }).err;
}

void test("keeps error details, causes and aggregated errors", () => {
	class DbError extends Error {
		code = "ECONNREFUSED";
		dbPassword = "sensitive";
	}
	const inner = new DbError("Connection refused");
	const err = serialize(new AggregateError([inner], "All failed", { cause: inner }));
	assert.equal(err.type, "AggregateError");
	assert.equal(err.message, "All failed");
	assert.match(String(err.stack), /log\.test\.ts/);
	for (const value of [err.cause, (err.errors as Array<unknown>)[0]]) {
		assert.ok(typeof value === "object" && value !== null);
		assert.partialDeepStrictEqual(value, {
			type: "DbError",
			message: "Connection refused",
			code: "ECONNREFUSED",
			dbPassword: "[Redacted]",
		});
	}

	const circular = new Error("Circular");
	circular.cause = circular;
	assert.equal(serialize(circular).cause, "[Circular]");
});

void test("redacts prefixed names, and credentials in urls", () => {
	let output = "";
	const log = createLogger({
		write(line) {
			output += line;
		},
	});
	log.info(
		{
			dbPassword: "sensitive",
			sessionToken: "sensitive",
			"x-auth-token": "sensitive",
			privateKey: "sensitive",
			url: "https://user:sensitive@example.org/a?token=sensitive#sensitive",
			path: "/b?token=sensitive",
			err: new Error('GET "https://example.org/c?token=sensitive" failed'),
			author: "Ada",
			question: "Why? Because.",
		},
		"See postgres://user:sensitive@db/app",
	);
	assert.doesNotMatch(output, /sensitive/);
	const record = JSON.parse(output) as Record<string, unknown>;
	assert.partialDeepStrictEqual(record, {
		url: "https://example.org/a",
		path: "/b",
		err: { message: 'GET "https://example.org/c" failed' },
		author: "Ada",
		question: "Why? Because.",
		msg: "See postgres://db/app",
	});
});

void test("stops writing when stdout is closed", { timeout: 10_000 }, async () => {
	const script = `
		import { logger } from ${JSON.stringify(new URL("../server/utils/log.ts", import.meta.url).href)};
		let count = 0;
		process.on("uncaughtException", (error) => {
			count++;
			if (count < 100) logger.error(error);
		});
		const interval = setInterval(() => logger.info("line"), 10);
		setTimeout(() => {
			clearInterval(interval);
			process.stderr.write(String(count));
		}, 500);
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
	assert.equal(code, 0);
	assert.equal(errors, "0");
});
