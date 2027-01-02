import assert from "node:assert/strict";
import { test } from "node:test";

import { getMissingVariables } from "#/scripts/env/get-missing-variables.ts";

const example = `# =====
# app
# =====

APP_URL="http://localhost:3000"
# number of the service issue
# APP_ID=

# =====
# search
# =====

# the local server, see \`docs/search.md\`.
SEARCH_URL="http://localhost:8108"
SEARCH_KEY="local"
`;

void test("adds new sections with their heading and comments", () => {
	const { names, text } = getMissingVariables(example, "APP_URL=\nAPP_ID=1\n");

	assert.deepEqual(names, ["SEARCH_URL", "SEARCH_KEY"]);
	assert.equal(text, `\n${example.slice(example.indexOf("# =====\n# search"))}`);
});

void test("adds single variables without the heading of their section", () => {
	const { names, text } = getMissingVariables(example, "APP_URL=\nSEARCH_URL=\nSEARCH_KEY=\n");

	assert.deepEqual(names, ["APP_ID"]);
	assert.equal(text, "\n# number of the service issue\n# APP_ID=\n");
});

void test("keeps variables which are set, or commented out", () => {
	const content = `export APP_URL = "https://example.com"\n#APP_ID=1\n# SEARCH_URL=\nSEARCH_KEY=\n`;

	assert.deepEqual(getMissingVariables(example, content), { names: [], text: "" });
});

void test("adds nothing when it runs again", () => {
	const content = `APP_ID=1\n`;
	const { text } = getMissingVariables(example, content);

	assert.deepEqual(getMissingVariables(example, `${content}${text}`), { names: [], text: "" });
});
