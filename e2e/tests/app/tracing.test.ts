import { randomBytes } from "node:crypto";

import { standInPort } from "#/e2e/lib/environment.ts";
import { expect, test } from "#/e2e/lib/test.ts";

/** Returns the traces which the app sent to the stand-in for the collector. */
async function getTraces(): Promise<Buffer> {
	const response = await fetch(`http://localhost:${String(standInPort)}/v1/traces`);

	return Buffer.from(await response.arrayBuffer());
}

function count(traces: Buffer, value: Buffer): number {
	let total = 0;
	for (let i = traces.indexOf(value); i !== -1; i = traces.indexOf(value, i + 1)) {
		total++;
	}
	return total;
}

function createHeaders(traceId: Buffer) {
	return { traceparent: `00-${traceId.toString("hex")}-${randomBytes(8).toString("hex")}-01` };
}

test.describe("tracing", () => {
	test("should send a trace of a page and its data, but not of health checks", async ({
		request,
	}) => {
		const pageTraceId = randomBytes(16);
		const healthTraceId = randomBytes(16);

		await request.get("/api/health/ready", { headers: createHeaders(healthTraceId) });
		await request.get("/en/imprint", { headers: createHeaders(pageTraceId) });

		/**
		 * The request, rendering, and `useAsyncData`. The api route may be cached. Spans are sent every
		 * five seconds.
		 */
		await expect
			.poll(async () => count(await getTraces(), pageTraceId), { timeout: 15_000 })
			.toBeGreaterThanOrEqual(3);

		const traces = await getTraces();
		expect(count(traces, healthTraceId)).toBe(0);
		expect(traces.toString("latin1")).toContain("GET /en/imprint");
	});
});
