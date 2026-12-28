import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";

import { base } from "#/config/oxlint/base.ts";
import { regexp } from "#/config/oxlint/regexp.ts";
import { vue } from "#/config/oxlint/vue.ts";

interface Rule {
	scope: string;
	value: string;
}

const plugins = new Set([
	"eslint",
	"import",
	"node",
	"oxc",
	"promise",
	"typescript",
	"unicorn",
	"vue",
]);

function getAvailableRules(): Array<string> {
	const output = execFileSync("pnpm", ["exec", "oxlint", "--rules", "--format=json"], {
		encoding: "utf-8",
	});
	return (JSON.parse(output) as Array<Rule>)
		.filter(({ scope }) => plugins.has(scope))
		.map(({ scope, value }) => (scope === "eslint" ? value : `${scope}/${value}`));
}

const configured = [base, regexp, vue].flatMap((config) => Object.keys(config.rules));

void test("oxlint rules are only configured once", () => {
	const duplicates = configured.filter((name, index) => configured.indexOf(name) !== index);
	assert.deepEqual(duplicates, []);
});

void test("oxlint rules exist", (t) => {
	const available = getAvailableRules();
	const unknown = configured.filter(
		(name) => !name.startsWith("regexp/") && !available.includes(name),
	);
	assert.deepEqual(unknown, []);

	/** Rules added by an oxlint upgrade stay off until they are configured. */
	const missing = available.filter((name) => !configured.includes(name));
	if (missing.length > 0) {
		t.diagnostic(`Rules not configured in \`config/oxlint\`: ${missing.join(", ")}`);
	}
});
