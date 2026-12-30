import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, describe, test } from "node:test";

import { getPackageName, getPatchedPaths } from "#/scripts/features/feature.ts";
import { git } from "#/scripts/features/git.ts";
import { addMessages, getAddedMessages, removeMessages } from "#/scripts/features/messages.ts";
import { mergeDifference, render, renderCommit } from "#/scripts/features/render.ts";

void test("reads the name of a package with a version range", () => {
	assert.equal(getPackageName("package@^1.0.0"), "package");
	assert.equal(getPackageName("@scope/package@^1.0.0"), "@scope/package");
});

void test("reads the paths of a patch, which can have spaces", () => {
	const patch = "diff --git a/a.ts b/a.ts\ndiff --git a/b c.ts b/b c.ts\n";
	assert.deepEqual(getPatchedPaths(patch), ["a.ts", "b c.ts"]);
});

void describe("messages", () => {
	const existing = { Header: { home: "Start" }, Page: { title: "Page" } };
	const added = { Header: { home: "Home", about: "About" }, Main: { title: "Main" } };

	void test("are added without replacing those of the app", () => {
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

	void test("are removed when the app changed them, but not those which it added", () => {
		const changed = {
			Header: { about: "Changed", home: "Start" },
			Main: { app: "App", title: "x" },
		};

		assert.deepEqual(removeMessages(changed, getAddedMessages(existing, added)), {
			Header: { home: "Start" },
			Main: { app: "App" },
		});
	});
});

function write(path: string, content: string): void {
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, content);
}

function read(path: string): string {
	return readFileSync(path, "utf-8");
}

function commit(message: string): string {
	git(["add", "--all"]);
	git(["commit", "--quiet", "--no-verify", "--message", message]);

	return git(["rev-parse", "HEAD"]);
}

/** A file which the template, the feature and the app change. */
function getShared(changes: Record<number, string>): string {
	return Array.from({ length: 20 }, (_, index) => `${changes[index] ?? String(index)}\n`).join("");
}

function writePatch(from: string, to: string): void {
	write("shared.txt", from);
	git(["add", "shared.txt"]);
	write("shared.txt", to);
	const patch = git(["diff", "--src-prefix=a/", "--dst-prefix=b/", "--", "shared.txt"]);
	write("features/news/changes.patch", `${patch}\n`);
	write("shared.txt", from);
}

void describe("changes of features", () => {
	const root = process.cwd();
	const page = "app/pages/(news)/[id].vue";
	let directory = "";
	/** Commits of the template: the first one, and one which changes it and its feature. */
	let first = "";
	let second = "";

	/** Creates an app from the first commit, which changed a line itself. */
	function createApp(): void {
		git(["reset", "--quiet", "--hard"]);
		git(["switch", "--quiet", "--force-create", "app", first]);
		git(["rm", "-r", "--quiet", "features"]);
		write("shared.txt", getShared({ 18: "app" }));
		commit("create app");
	}

	function addNews(): void {
		mergeDifference(render(first, []), render(first, ["news"]));
		commit("add news");
	}

	before(() => {
		directory = mkdtempSync(join(tmpdir(), "features-test-"));
		process.chdir(directory);

		git(["init", "--quiet"]);
		git(["config", "user.name", "Test"]);
		git(["config", "user.email", "test@example.com"]);
		git(["config", "commit.gpgSign", "false"]);

		writePatch(getShared({}), getShared({ 10: "news" }));
		write(`features/news/files/${page}`, "news\n");
		first = commit("template");

		writePatch(getShared({ 2: "template" }), getShared({ 2: "template", 10: "better news" }));
		write(`features/news/files/${page}`, "better news\n");
		second = commit("improve news");
	});

	after(() => {
		process.chdir(root);
		rmSync(directory, { recursive: true });
	});

	void test("adding keeps the changes of the app, and removing restores them", () => {
		createApp();
		addNews();

		assert.equal(read(page), "news\n");
		assert.equal(read("shared.txt"), getShared({ 10: "news", 18: "app" }));

		mergeDifference(render(first, ["news"]), render(first, []));

		assert.equal(git(["diff", "HEAD~1"]), "");
	});

	void test("picking a commit of the template also changes the added feature", () => {
		createApp();
		addNews();
		git(["cherry-pick", renderCommit(second, ["news"])!]);

		assert.equal(read(page), "better news\n");
		assert.equal(read("shared.txt"), getShared({ 2: "template", 10: "better news", 18: "app" }));
		assert.equal(
			git(["log", "-1", "--format=%B"]),
			`improve news\n\n(cherry picked from commit ${second})`,
		);
	});

	void test("picking a commit of the template leaves out features which were not added", () => {
		createApp();
		git(["cherry-pick", renderCommit(second, [])!]);

		assert.equal(read("shared.txt"), getShared({ 2: "template", 18: "app" }));
		assert.equal(git(["ls-files"]), "shared.txt");
	});
});
