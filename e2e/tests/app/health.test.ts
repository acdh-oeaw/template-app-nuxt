import { expect, test } from "#/e2e/lib/test.ts";

test.describe("health checks", () => {
	for (const pathname of ["/api/health/live", "/api/health/ready"]) {
		test(`${pathname} should respond with ok`, async ({ request }) => {
			const response = await request.get(pathname, { maxRedirects: 0 });

			expect(response.status()).toBe(200);
			expect(response.headers()["cache-control"]).toBe("no-store");
			expect(await response.json()).toStrictEqual({ status: "ok" });
		});
	}
});
