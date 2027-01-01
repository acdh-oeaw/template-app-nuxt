import assert from "node:assert/strict";
import { test } from "node:test";

import { serializeJsonLd } from "#/app/utils/serialize-json-ld.ts";

void test("json-ld cannot close the script element, and keeps its text", () => {
	const name = `Art & "Culture" </script><!-- <script>`;
	const json = serializeJsonLd({ "@context": "https://schema.org", "@type": "WebSite", name });

	assert.ok(!json.includes("<"));
	assert.deepEqual(JSON.parse(json), {
		"@context": "https://schema.org",
		"@type": "WebSite",
		name,
	});
});
