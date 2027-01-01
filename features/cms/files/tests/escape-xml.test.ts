import assert from "node:assert/strict";
import { test } from "node:test";

import { escapeXml } from "#/server/utils/escape-xml.ts";

void test("escapes characters with a meaning in xml", () => {
	assert.equal(
		escapeXml('Letters & "Diaries" <1900> &amp;'),
		"Letters &amp; &quot;Diaries&quot; &lt;1900&gt; &amp;amp;",
	);
});

void test("removes control characters, but keeps whitespace", () => {
	assert.equal(escapeXml("a\u0002b\u000Bc\td\ne"), "abc\td\ne");
});
