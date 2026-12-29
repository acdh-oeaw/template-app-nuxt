import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
	cpSync,
	existsSync,
	globSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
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

void test("does not save an edit which is not complete", () => {
	const directory = mkdtempSync(join(tmpdir(), "features-test-"));
	/** Git hooks set variables which point to the repository of the app. */
	const env = Object.fromEntries(
		Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")),
	);

	function run(command: string, ...args: Array<string>) {
		return spawnSync(command, args, { cwd: directory, encoding: "utf-8", env });
	}

	function git(...args: Array<string>): string {
		const config = ["user.name=Test", "user.email=test@example.com", "commit.gpgSign=false"];
		const result = run("git", ...config.flatMap((entry) => ["-c", entry]), ...args);
		assert.equal(result.status, 0, result.stderr);

		return result.stdout;
	}

	function feature(...args: Array<string>) {
		return run(process.execPath, "scripts/features.ts", ...args);
	}

	function write(path: string, content: string) {
		writeFileSync(join(directory, path), content);
	}

	try {
		for (const path of ["features/example", "i18n/messages", "scripts"]) {
			mkdirSync(join(directory, path), { recursive: true });
		}
		cpSync(join(root, "scripts/features.ts"), join(directory, "scripts/features.ts"));
		write("package.json", JSON.stringify({ type: "module" }));
		write("i18n/messages/en.json", "{}");
		write(
			"features/example/feature.json",
			JSON.stringify({
				description: "Example",
				steps: [],
				dependencies: ["example@1.0.0"],
				devDependencies: [],
				scripts: {},
				messages: { en: {} },
			} satisfies Feature),
		);
		write("file.txt", "template\n");
		git("init", "--quiet");
		git("add", "--all");
		git("commit", "--quiet", "--message", "template");

		write("file.txt", "feature\n");
		const patch = git("diff", "--src-prefix=a/", "--dst-prefix=b/");
		write("features/example/changes.patch", patch);
		write("file.txt", "changed template\n");
		git("add", "--all");
		git("commit", "--quiet", "--message", "change");

		assert.match(feature("edit", "example").stderr, /Resolve the conflicts/);
		const withConflicts = feature("save", "example");
		assert.equal(withConflicts.status, 1);
		assert.match(withConflicts.stderr, /Nothing was saved\. Resolve the conflicts/);

		write("file.txt", "resolved\n");
		git("add", "file.txt");
		const withoutContinue = feature("save", "example");
		assert.equal(withoutContinue.status, 1);
		assert.match(withoutContinue.stderr, /dependencies, scripts and messages are missing/);

		assert.equal(git("diff", "HEAD", "--name-only"), "file.txt\n");
		assert.equal(readFileSync(join(directory, "features/example/changes.patch"), "utf-8"), patch);
	} finally {
		rmSync(directory, { recursive: true });
	}
});
