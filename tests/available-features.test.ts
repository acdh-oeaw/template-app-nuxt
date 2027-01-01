import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import * as v from "valibot";

import {
	featureSchema,
	getPackageName,
	getPatchedPaths,
	isExcluded,
	type PackageJson,
	templateSchema,
} from "#/scripts/features/feature.ts";
import { render } from "#/scripts/features/render.ts";

const root = join(import.meta.dirname, "..");

function read(path: string): string {
	return readFileSync(join(root, path), "utf-8");
}

/** Apps don't maintain the features which they can add. */
const isTemplate = process.env.GITHUB_REPOSITORY === "acdh-oeaw/template-app-nuxt";
const skip = isTemplate ? false : "only runs in ci of the template";
const names = isTemplate ? readdirSync(join(root, "features")).toSorted() : [];
const { features: added } = v.parse(templateSchema, JSON.parse(read("config/template.json")));

void test("ci runs without features, and with each one", { skip }, () => {
	const workflow = read(".github/workflows/validate.yaml");
	const matrix = /^\s+feature: .*&& '(?<names>\[.*?\])'/m.exec(workflow)?.groups?.names ?? "[]";

	assert.deepEqual(JSON.parse(matrix), ["none", ...names]);
});

void test("all features can be added together", { skip }, () => {
	/** In ci, one was already added. */
	if (added.length === 0) {
		assert.match(render("HEAD", names), /^[0-9a-f]{40}$/);
	}
});

for (const name of names.filter((other) => !added.includes(other))) {
	void test(`${name} has a valid feature.json, with what is not in the template yet`, () => {
		const feature = v.parse(featureSchema, JSON.parse(read(`features/${name}/feature.json`)));
		const packageJson = JSON.parse(read("package.json")) as PackageJson;
		const installed = { ...packageJson.dependencies, ...packageJson.devDependencies };

		assert.deepEqual(
			feature.dependencies
				.concat(feature.devDependencies)
				.filter((dependency) => Object.hasOwn(installed, getPackageName(dependency))),
			[],
		);
		assert.deepEqual(
			Object.keys(feature.scripts).filter((script) => Object.hasOwn(packageJson.scripts, script)),
			[],
		);
		assert.deepEqual(
			Object.keys(feature.messages).map((locale) => `${locale}.json`),
			readdirSync(join(root, "i18n/messages")).toSorted(),
		);
	});

	void test(`${name} only patches files which exist, and are not excluded`, () => {
		const path = `features/${name}/changes.patch`;
		const paths = existsSync(join(root, path)) ? getPatchedPaths(read(path)) : [];

		assert.deepEqual(
			paths.filter((patched) => isExcluded(patched) || !existsSync(join(root, patched))),
			[],
		);
	});
}
