import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, globSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { parseArgs } from "node:util";

const usage = `Usage: pnpm run feature <command> <name>

  apply <name>  Add a feature to the app: applies its patch, installs its dependencies, adds its messages, and
                deletes it from \`features/\`. With --exact, it fails instead of merging when the patch does not
                apply cleanly.
  edit <name>   Apply a feature to change it, keeping it in \`features/\`.
  save <name>   Write the changes back to \`features/\`, and revert them.

After resolving the conflicts of a patch, run \`apply\` or \`edit\` again with --continue.`;

export interface Messages {
	[key: string]: Messages | string;
}

/** Everything but the description and steps is written by `save`. */
export interface Feature {
	description: string;
	/** Changes which the patch cannot make, like setting a secret. */
	steps: Array<string>;
	dependencies: Array<string>;
	devDependencies: Array<string>;
	scripts: Record<string, string>;
	/** By locale. */
	messages: Record<string, Messages>;
}

/** These change too often for a patch, so they are in `feature.json`. */
export const excludedPaths = ["features/", "i18n/messages/", "package.json", "pnpm-lock.yaml"];

/** Independent of the git config of the user, like `diff.mnemonicPrefix`. */
const diffOptions = [
	"--binary",
	"--no-color",
	"--no-ext-diff",
	"--src-prefix=a/",
	"--dst-prefix=b/",
];

class FeatureError extends Error {
	override readonly name = "FeatureError";
}

/** Keeps existing messages, because the app can have changed them. Messages are sorted by key. */
export function addMessages(existing: Messages, added: Messages): Messages {
	const merged: Messages = { ...existing };

	for (const [key, value] of Object.entries(added)) {
		const current = merged[key];

		if (current == null) {
			merged[key] = value;
		} else if (typeof current !== "string" && typeof value !== "string") {
			merged[key] = addMessages(current, value);
		}
	}

	return Object.fromEntries(Object.entries(merged).toSorted(([a], [b]) => (a < b ? -1 : 1)));
}

/** Returns the messages which are not in the previous ones. */
export function getAddedMessages(previous: Messages, current: Messages): Messages {
	const added: Messages = {};

	for (const [key, value] of Object.entries(current)) {
		const before = previous[key];

		if (before == null) {
			added[key] = value;
		} else if (typeof before !== "string" && typeof value !== "string") {
			const nested = getAddedMessages(before, value);
			if (Object.keys(nested).length > 0) {
				added[key] = nested;
			}
		}
	}

	return added;
}

function git(...args: Array<string>): string {
	return execFileSync("git", args, { encoding: "utf-8", maxBuffer: 100 * 1024 * 1024 });
}

function tryGit(args: Array<string>, env: Record<string, string> = {}): boolean {
	return spawnSync("git", args, { stdio: "inherit", env: { ...process.env, ...env } }).status === 0;
}

function pnpm(...args: Array<string>): void {
	execFileSync("pnpm", args, { stdio: "inherit" });
}

function readJson(path: string): unknown {
	return JSON.parse(readFileSync(path, "utf-8"));
}

function writeJson(path: string, value: unknown): void {
	writeFileSync(path, `${JSON.stringify(value, null, "\t")}\n`);
}

function getPatchPath(name: string): string {
	return `features/${name}/changes.patch`;
}

function readFeature(name: string): Feature {
	const path = `features/${name}/feature.json`;

	if (!/^[a-z-]+$/.test(name) || !existsSync(path)) {
		const names = globSync("features/*/feature.json").map((file) => basename(join(file, "..")));
		throw new FeatureError(`Expected the name of a feature: ${names.join(", ")}.`);
	}

	return readJson(path) as Feature;
}

function assertCleanWorkingTree(): void {
	if (git("status", "--porcelain").trim() !== "") {
		throw new FeatureError("Commit or stash your changes first.");
	}
}

/**
 * Returns false when nothing was changed, because the files which the patch was made from are
 * missing.
 */
function mergePatch(path: string): boolean {
	if (tryGit(["apply", "--index", "--3way", path])) {
		return true;
	}
	if (git("ls-files", "--unmerged").trim() !== "") {
		throw new FeatureError("Resolve the conflicts, and run the command again with --continue.");
	}

	return false;
}

/**
 * Merging needs the files which the patch was made from, which an app only has from the commit of
 * the template it was created from. The patch applies to the current template, so take them from
 * there.
 */
function mergePatchWithTemplate(path: string): boolean {
	const { repository } = readJson("config/template.json") as { repository: string };
	const directory = mkdtempSync(join(tmpdir(), "feature-"));

	try {
		if (!tryGit(["fetch", "--quiet", "--no-tags", repository, "main"])) {
			throw new FeatureError(`Nothing was changed, because fetching ${repository} failed.`);
		}

		const base = git("rev-parse", "FETCH_HEAD").trim();
		const env = { GIT_INDEX_FILE: join(directory, "index") };

		if (!tryGit(["read-tree", base], env) || !tryGit(["apply", "--cached", path], env)) {
			throw new FeatureError(
				`Nothing was changed, because the patch is outdated. Copy it from ${repository} again.`,
			);
		}

		const tree = execFileSync("git", ["write-tree"], {
			encoding: "utf-8",
			env: { ...process.env, ...env },
		}).trim();
		const patchPath = join(directory, "changes.patch");
		writeFileSync(patchPath, git("diff", ...diffOptions, "--full-index", base, tree));

		return mergePatch(patchPath);
	} finally {
		rmSync(directory, { recursive: true });
	}
}

function applyPatch(name: string, isExact: boolean): void {
	const path = getPatchPath(name);

	if (isExact) {
		if (!tryGit(["apply", "--index", path])) {
			throw new FeatureError(
				`The patch does not apply. Update it with \`pnpm run feature edit ${name}\`.`,
			);
		}
	} else if (!mergePatch(path) && !mergePatchWithTemplate(path)) {
		throw new FeatureError("Nothing was changed. See the errors of git above.");
	}
}

function install(feature: Feature): void {
	for (const path of globSync("i18n/messages/*.json")) {
		const locale = basename(path, ".json");
		const messages = feature.messages[locale] ?? feature.messages.en ?? {};

		if (feature.messages[locale] == null && feature.messages.en != null) {
			process.stdout.write(`Translate the new messages in ${path}, which are in English.\n`);
		}

		writeJson(path, addMessages(readJson(path) as Messages, messages));
	}

	const packageJson = readJson("package.json") as { scripts: Record<string, string> };
	const scripts = { ...packageJson.scripts, ...feature.scripts };
	writeJson("package.json", {
		...packageJson,
		scripts: Object.fromEntries(Object.entries(scripts).toSorted(([a], [b]) => (a < b ? -1 : 1))),
	});

	if (feature.dependencies.length > 0) {
		pnpm("add", ...feature.dependencies);
	}
	if (feature.devDependencies.length > 0) {
		pnpm("add", "--save-dev", ...feature.devDependencies);
	}
}

function add(name: string, options: { isContinue: boolean; isExact: boolean }): Feature {
	const feature = readFeature(name);

	if (options.isContinue) {
		if (git("ls-files", "--unmerged").trim() !== "") {
			throw new FeatureError("Resolve all conflicts, and add the files with `git add`.");
		}
		if (git("status", "--porcelain").trim() === "") {
			throw new FeatureError("The patch is not applied. Run the command without --continue.");
		}
	} else {
		assertCleanWorkingTree();
		/** A new feature has no patch until it is saved. */
		if (existsSync(getPatchPath(name))) {
			applyPatch(name, options.isExact);
		}
	}

	install(feature);

	return feature;
}

function apply(name: string, options: { isContinue: boolean; isExact: boolean }): void {
	const { steps } = add(name, options);

	rmSync(`features/${name}`, { recursive: true });
	git("add", "--all");

	process.stdout.write(
		`Added ${name}. What is left to do:\n${steps.map((step) => `- ${step}\n`).join("")}`,
	);
}

function getAdded(
	previous: Record<string, string> = {},
	current: Record<string, string> = {},
): Record<string, string> {
	return Object.fromEntries(Object.entries(current).filter(([key]) => previous[key] == null));
}

/** `save` would otherwise write conflict markers, or leave out what `edit` has not added yet. */
function assertCompleteEdit(name: string, feature: Feature): void {
	if (git("ls-files", "--unmerged").trim() !== "") {
		throw new FeatureError(
			`Nothing was saved. Resolve the conflicts, add the files with \`git add\`, and run \`pnpm run feature edit ${name} --continue\` first.`,
		);
	}

	const { dependencies, devDependencies, messages, scripts } = feature;
	const hasAdditions = [dependencies, devDependencies, scripts, ...Object.values(messages)].some(
		(additions) => Object.keys(additions).length > 0,
	);

	if (hasAdditions && git("diff", "HEAD", "--", "package.json", "i18n/messages/").trim() === "") {
		throw new FeatureError(
			`Nothing was saved, because the dependencies, scripts and messages are missing. Run \`pnpm run feature edit ${name} --continue\` first.`,
		);
	}
}

function save(name: string): void {
	interface PackageJson {
		dependencies: Record<string, string>;
		devDependencies: Record<string, string>;
		scripts: Record<string, string>;
	}

	const feature = readFeature(name);
	assertCompleteEdit(name, feature);

	const previous = JSON.parse(git("show", "HEAD:package.json")) as PackageJson;
	const current = readJson("package.json") as PackageJson;

	function getAddedPackages(field: "dependencies" | "devDependencies"): Array<string> {
		return Object.entries(getAdded(previous[field], current[field])).map((entry) =>
			entry.join("@"),
		);
	}

	const paths = [".", ...excludedPaths.map((path) => `:(exclude)${path}`)];
	/** Includes new files in the diff. */
	git("reset", "--quiet");
	git("add", "--intent-to-add", "--", ...paths);
	const patch = git("diff", "HEAD", ...diffOptions, "--", ...paths);

	if (patch === "") {
		throw new FeatureError("There are no changes to save.");
	}

	writeFileSync(getPatchPath(name), patch);
	writeJson(`features/${name}/feature.json`, {
		...feature,
		dependencies: getAddedPackages("dependencies"),
		devDependencies: getAddedPackages("devDependencies"),
		scripts: getAdded(previous.scripts, current.scripts),
		messages: Object.fromEntries(
			globSync("i18n/messages/*.json")
				.toSorted()
				.map((path) => [
					basename(path, ".json"),
					getAddedMessages(
						JSON.parse(git("show", `HEAD:${path}`)) as Messages,
						readJson(path) as Messages,
					),
				]),
		),
	} satisfies Feature);

	git("apply", "--reverse", getPatchPath(name));
	git("reset", "--quiet");
	git("checkout", "HEAD", "--", "package.json", "pnpm-lock.yaml", "i18n/messages/");
	pnpm("exec", "oxfmt", "--write", `features/${name}/feature.json`);
	pnpm("install");

	process.stdout.write(`Saved ${name} to \`features/${name}/\`, and reverted its changes.\n`);
}

function run(): void {
	const { positionals, values } = parseArgs({
		allowPositionals: true,
		options: {
			continue: { type: "boolean", default: false },
			exact: { type: "boolean", default: false },
		},
	});
	const [command, name = ""] = positionals;
	const options = { isContinue: values.continue, isExact: values.exact };

	switch (command) {
		case "apply": {
			apply(name, options);
			break;
		}
		case "edit": {
			add(name, options);
			process.stdout.write(`Change ${name}, then run \`pnpm run feature save ${name}\`.\n`);
			break;
		}
		case "save": {
			save(name);
			break;
		}
		default: {
			throw new FeatureError(usage);
		}
	}
}

if (process.argv[1] === import.meta.filename) {
	process.chdir(join(import.meta.dirname, ".."));

	try {
		run();
	} catch (error) {
		if (!(error instanceof FeatureError)) {
			throw error;
		}

		process.stderr.write(`${error.message}\n`);
		process.exitCode = 1;
	}
}
