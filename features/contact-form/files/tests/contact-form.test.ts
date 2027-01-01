import assert from "node:assert/strict";
import { mock, test } from "node:test";

import * as v from "valibot";

import { createMail, getInvalidFields, messageSchema } from "#/server/contact/message.ts";
import {
	createRateLimiter,
	getAddressKey,
	getForwardedAddress,
} from "#/server/contact/rate-limit.ts";

void test("replies go to the sender of the message", () => {
	const message = v.parse(messageSchema, {
		name: " Ada Lovelace ",
		email: "ada@example.com",
		message: "Hello!",
	});

	assert.deepEqual(createMail(message, "contact@example.com"), {
		to: "contact@example.com",
		replyTo: { name: "Ada Lovelace", address: "ada@example.com" },
		subject: "Contact form: Ada Lovelace",
		text: "Ada Lovelace <ada@example.com> wrote:\n\nHello!",
	});
});

void test("returns invalid fields, also when they are missing or could add headers", () => {
	const { issues = [] } = v.safeParse(messageSchema, {
		name: "Ada\r\nBcc: other@example.com",
		email: "ada@example.com\r\nBcc: other@example.com",
	});

	assert.deepEqual(getInvalidFields(issues), ["name", "email", "message"]);
});

void test("limits requests per key until the window ends", () => {
	mock.timers.enable({ apis: ["Date"] });

	try {
		const limiter = createRateLimiter({ limit: 2, windowMs: 1000 });

		assert.deepEqual(
			["a", "a", "a"].map((key) => limiter.consume(key)),
			[true, true, false],
		);
		assert.equal(limiter.consume("b"), true);

		mock.timers.tick(1000);
		assert.equal(limiter.consume("a"), true);
	} finally {
		mock.timers.reset();
	}
});

void test("only uses addresses which a trusted proxy added", () => {
	const forwardedFor = "192.0.2.1, 198.51.100.1, 203.0.113.1";

	assert.equal(getForwardedAddress(forwardedFor, 0), undefined);
	assert.equal(getForwardedAddress(forwardedFor, 1), "203.0.113.1");
	assert.equal(getForwardedAddress(forwardedFor, 2), "198.51.100.1");
	assert.equal(getForwardedAddress("203.0.113.1", 2), undefined);
	assert.equal(getForwardedAddress(null, 1), undefined);
});

void test("uses the same key for all addresses in an ipv6 network", () => {
	assert.equal(getAddressKey("203.0.113.1"), "203.0.113.1");
	assert.equal(getAddressKey("::ffff:203.0.113.1"), "203.0.113.1");
	assert.equal(getAddressKey("2001:0DB8:1:2:3:4:5:6"), "2001:db8:1:2");
	assert.equal(getAddressKey("2001:db8:1:2::1"), "2001:db8:1:2");
	assert.equal(getAddressKey("2001:db8::1"), "2001:db8:0:0");
	assert.equal(getAddressKey("::1"), "0:0:0:0");
});
