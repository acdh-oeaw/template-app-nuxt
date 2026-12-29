import assert from "node:assert/strict";
import { existsSync, globSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { test } from "node:test";

import { addMessages, excludedPaths, type Feature, getAddedMessages } from "#/scripts/features.ts";

const root = join(import.meta.dirname, "..");

/** Apps can have other locales, and don't maintain the patches. */
const skip =
	process.env.GITHUB_REPOSITORY === "acdh-oeaw/template-app-nuxt"
		? false
		: "only runs in ci of the template";

const names = globSync("features/*/feature.json", { cwd: root })
	.map((path) => basename(dirname(path)))
	.toSorted();

function read(path: string): string {
	return readFileSync(join(root, path), "utf-8");
}

void test("ci runs with each feature", { skip }, () => {
	const workflow = read(".github/workflows/validate.yaml");
	const matrix = /^\s+feature: .*&& '(?<names>\[.*?\])'/m.exec(workflow)?.groups?.names ?? "[]";
	const tested = new Set(JSON.parse(matrix) as Array<string>);

	assert.ok(tested.has("none"));
	assert.deepEqual(
		names.filter((name) => !tested.has(name)),
		[],
	);
});

for (const name of names) {
	void test(`patch of ${name} leaves out what is in feature.json`, { skip }, () => {
		const patch = read(`features/${name}/changes.patch`);
		const paths = Array.from(patch.matchAll(/^diff --git a\/(\S+) /gm), ([, path = ""]) => path);

		assert.ok(paths.length > 0);
		assert.deepEqual(
			paths.filter((path) => excludedPaths.some((excluded) => path.startsWith(excluded))),
			[],
		);
	});

	void test(`${name} has messages in every locale`, { skip }, () => {
		const { messages } = JSON.parse(read(`features/${name}/feature.json`)) as Feature;

		for (const path of globSync("i18n/messages/*.json", { cwd: root })) {
			assert.ok(existsSync(join(root, path)));
			assert.ok(messages[basename(path, ".json")], path);
		}
	});
}

void test("adds messages without replacing those of the app", () => {
	const existing = { Header: { home: "Start" }, Page: { title: "Page" } };
	const added = { Header: { home: "Home", about: "About" }, Main: { title: "Main" } };
	const merged = addMessages(existing, added);

	assert.equal(
		JSON.stringify(merged),
		JSON.stringify({
			Header: { about: "About", home: "Start" },
			Main: { title: "Main" },
			Page: { title: "Page" },
		}),
	);
	assert.deepEqual(getAddedMessages(existing, merged), {
		Header: { about: "About" },
		Main: { title: "Main" },
	});
});
