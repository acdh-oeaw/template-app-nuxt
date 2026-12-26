import assert from "node:assert/strict";
import { test } from "node:test";

import stylelint from "stylelint";
import order from "stylelint-order";

import config from "#/stylelint.config.ts";

void test("stylelint rules exist", (t) => {
	const available = [...Object.keys(stylelint.rules), ...order.map((plugin) => plugin.ruleName)];
	const configured = Object.keys(config.rules ?? {});
	const unknown = configured.filter((name) => !available.includes(name));
	assert.deepEqual(unknown, []);

	/** Rules added by a stylelint or plugin upgrade stay off until they are configured. */
	const missing = available.filter((name) => !configured.includes(name));
	if (missing.length > 0) {
		t.diagnostic(`Rules not configured in \`stylelint.config.ts\`: ${missing.join(", ")}`);
	}
});
