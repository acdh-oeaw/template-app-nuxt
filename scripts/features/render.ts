import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { FeatureError, templatePaths } from "#/scripts/features/feature.ts";
import { git, gitBuffer, hasConflicts, splitEntries, tryGit } from "#/scripts/features/git.ts";

/** For commits which are only used to merge, also where git has no user, like in ci. */
const identity = {
	GIT_AUTHOR_EMAIL: "feature@localhost",
	GIT_AUTHOR_NAME: "feature",
	GIT_COMMITTER_EMAIL: "feature@localhost",
	GIT_COMMITTER_NAME: "feature",
};

/** Creates a commit which no branch contains. */
function commitTree(tree: string, parent?: string): string {
	const parents = parent == null ? [] : ["-p", parent];

	return git(["commit-tree", tree, ...parents, "-m", "feature"], { env: identity });
}

/** Changes a tree in an index of its own, so that the one of the repository stays as it is. */
function changeTree(tree: string, change: (env: Record<string, string>) => void): string {
	const directory = mkdtempSync(join(tmpdir(), "feature-"));
	const env = { GIT_INDEX_FILE: join(directory, "index") };

	try {
		git(["read-tree", tree], { env });
		change(env);

		return git(["write-tree"], { env });
	} finally {
		rmSync(directory, { recursive: true });
	}
}

/** The names of the features in `features/` of a commit. */
export function getFeatureNames(commit: string): Array<string> {
	const output = git(["ls-tree", "-d", "-z", "--name-only", commit, "features/"]);

	return splitEntries(output).map((path) => path.slice("features/".length));
}

function renderFeature(commit: string, name: string): string {
	return changeTree(commit, (env) => {
		const prefix = `features/${name}/files/`;
		const existing = new Set(splitEntries(git(["ls-files", "-z"], { env })));
		const files = splitEntries(git(["ls-tree", "-r", "-z", commit, "--", prefix])).map((entry) =>
			entry.replace(`\t${prefix}`, "\t"),
		);
		const duplicates = files
			.map((entry) => entry.slice(entry.indexOf("\t") + 1))
			.filter((path) => existing.has(path));

		if (duplicates.length > 0) {
			throw new FeatureError(
				`Files of ${name} already exist in the template: ${duplicates.join(", ")}.`,
			);
		}

		const input = files.map((entry) => `${entry}\0`).join("");
		git(["update-index", "-z", "--index-info"], { env, input });

		const patchPath = `features/${name}/changes.patch`;

		if (git(["ls-tree", "--name-only", commit, "--", patchPath]) !== "") {
			const patch = gitBuffer(["show", `${commit}:${patchPath}`]);

			if (!tryGit(["apply", "--cached"], { env, input: patch })) {
				throw new FeatureError(
					`The patch of ${name} does not apply. Update it with \`pnpm run feature edit ${name}\`.`,
				);
			}
		}
	});
}

/**
 * Returns the tree of the template at a commit, with features added. Each feature is added to the
 * template on its own, and then merged with the others, so that the order does not matter.
 */
export function render(commit: string, features: Array<string>): string {
	const names = getFeatureNames(commit);
	const missing = features.filter((name) => !names.includes(name));

	if (missing.length > 0) {
		throw new FeatureError(
			`The template does not have ${missing.join(", ")} in \`features/\` at ${commit}.`,
		);
	}

	let tree = git(["rev-parse", `${commit}^{tree}`]);

	for (const name of features.toSorted()) {
		const current = commitTree(tree);
		const added = commitTree(renderFeature(commit, name));
		const result = spawnSync(
			"git",
			["merge-tree", "--write-tree", `--merge-base=${commit}`, current, added],
			{ encoding: "utf-8" },
		);

		if (result.status !== 0) {
			throw new FeatureError(
				`${name} conflicts with other features in the template:\n${result.stdout}${result.stderr}`,
			);
		}

		tree = result.stdout.trim();
	}

	return tree;
}

function removeTemplatePaths(tree: string): string {
	return changeTree(tree, (env) => {
		const options = ["-r", "--cached", "--force", "--quiet", "--ignore-unmatch"];
		git(["rm", ...options, "--", ...templatePaths], { env });
	});
}

/**
 * Creates a commit with what a commit of the template changes in an app with these features, which
 * includes changes to the features. It has the author and message of the original. Returns `null`
 * when nothing changes for the app.
 */
export function renderCommit(commit: string, features: Array<string>): string | null {
	const from = removeTemplatePaths(render(`${commit}^`, features));
	const to = removeTemplatePaths(render(commit, features));

	if (from === to) {
		return null;
	}

	const [name = "", email = "", date = "", ...message] = git([
		"log",
		"-1",
		"--format=%an%n%ae%n%aI%n%B",
		commit,
	]).split("\n");
	const env = {
		...identity,
		GIT_AUTHOR_DATE: date,
		GIT_AUTHOR_EMAIL: email,
		GIT_AUTHOR_NAME: name,
	};
	const body = `${message.join("\n").trim()}\n\n(cherry picked from commit ${commit})`;

	return git(["commit-tree", to, "-p", commitTree(from), "-m", body], { env });
}

/** Merges the difference between two trees into the working tree. Can leave conflicts. */
export function mergeDifference(from: string, to: string): void {
	if (from === to) {
		return;
	}

	const commit = commitTree(to, commitTree(from));

	if (!tryGit(["cherry-pick", "--no-commit", commit]) && !hasConflicts()) {
		throw new FeatureError("Nothing was changed. See the error of git above.");
	}
}
