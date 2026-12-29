import assert from "node:assert/strict";
import { existsSync, globSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { test } from "node:test";

import {
	addMessages,
	excludedPaths,
	type Feature,
	getAddedMessages,
	getMatrix,
	noFeature,
	removeFromMatrix,
	workflowPath,
} from "#/scripts/features.ts";

const root = join(import.meta.dirname, "..");
const names = globSync("features/*/feature.json", { cwd: root })
	.map((path) => basename(dirname(path)))
	.toSorted();

function read(path: string): string {
	return readFileSync(join(root, path), "utf-8");
}

void test("ci runs without features, and with each one", () => {
	assert.deepEqual(getMatrix(read(workflowPath)), [noFeature, ...names]);
});

for (const name of names) {
	void test(`patch of ${name} leaves out what is in feature.json`, () => {
		const patch = read(`features/${name}/changes.patch`);
		const paths = Array.from(patch.matchAll(/^diff --git a\/(\S+) /gm), ([, path = ""]) => path);

		assert.ok(paths.length > 0);
		assert.deepEqual(
			paths.filter((path) => excludedPaths.some((excluded) => path.startsWith(excluded))),
			[],
		);
	});

	void test(`${name} has messages in every locale`, () => {
		const { messages } = JSON.parse(read(`features/${name}/feature.json`)) as Feature;

		for (const path of globSync("i18n/messages/*.json", { cwd: root })) {
			assert.ok(existsSync(join(root, path)));
			assert.ok(messages[basename(path, ".json")], path);
		}
	});
}

void test("removes a feature from the matrix", () => {
	const workflow = "      matrix:\n        feature: [none, a, b]\n    steps:\n";

	assert.equal(
		removeFromMatrix(workflow, "a"),
		"      matrix:\n        feature: [none, b]\n    steps:\n",
	);
});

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
