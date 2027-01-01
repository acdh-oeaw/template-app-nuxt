import { execFileSync } from "node:child_process";
import {
	copyFileSync,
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
import { parseArgs } from "node:util";

import * as v from "valibot";

import {
	type Feature,
	FeatureError,
	featureSchema,
	getAdded,
	getPackageName,
	isExcluded,
	type Messages,
	type PackageJson,
	type Template,
	templateSchema,
} from "#/scripts/features/feature.ts";
import { git, gitBuffer, hasConflicts, splitEntries, tryGit } from "#/scripts/features/git.ts";
import { addMessages, getAddedMessages, removeMessages } from "#/scripts/features/messages.ts";
import {
	getFeatureNames,
	mergeDifference,
	render,
	renderCommit,
} from "#/scripts/features/render.ts";

const usage = `Usage: pnpm run feature <command> [name]

  list            List the features which the template offers.
  add <name>      Add a feature: merges its changes, and adds its dependencies, scripts and messages.
  remove <name>   Remove a feature which was added.
  pick <hash>...  Cherry-pick commits of the template, with their changes to the added features.

  In the template:

  edit <name>     Add a feature to change it, or create a new one. Merges when its patch does not
                  apply anymore.
  save <name>     Write the changes to \`features/<name>/\`, and revert them.

After resolving conflicts, and adding the files with \`git add\`, run the command again with
--continue.`;

const templatePath = "config/template.json";

function pnpm(...args: Array<string>): void {
	execFileSync("pnpm", args, { stdio: "inherit" });
}

function readJson(path: string): unknown {
	return JSON.parse(readFileSync(path, "utf-8"));
}

function readCommittedJson(commit: string, path: string): unknown {
	return JSON.parse(git(["show", `${commit}:${path}`]));
}

function writeJson(path: string, value: unknown): void {
	writeFileSync(path, `${JSON.stringify(value, null, "\t")}\n`);
	execFileSync("pnpm", ["exec", "oxfmt", "--write", path]);
}

function readTemplate(): Template {
	return v.parse(templateSchema, readJson(templatePath));
}

/** The commit of the template the repository is based on, which is its own when it is the template. */
function getTemplateCommit({ commit, repository }: Template): string {
	if (commit == null) {
		return git(["rev-parse", "HEAD"]);
	}

	const object = git(["cat-file", "--batch-check"], { input: `${commit}^{tree}\n` });

	if (
		object.endsWith("missing") &&
		!tryGit(["fetch", "--quiet", "--no-tags", repository, commit])
	) {
		throw new FeatureError(
			`Nothing was changed, because fetching ${commit} from ${repository} failed.`,
		);
	}

	return commit;
}

function readFeature(commit: string, name: string): Feature {
	const names = getFeatureNames(commit);

	if (!names.includes(name)) {
		throw new FeatureError(`Expected the name of a feature: ${names.join(", ")}.`);
	}

	return v.parse(featureSchema, readCommittedJson(commit, `features/${name}/feature.json`));
}

function assertCleanWorkingTree(): void {
	if (git(["status", "--porcelain"]) !== "") {
		throw new FeatureError("Commit or stash your changes first.");
	}
}

function assertNoConflicts(): void {
	if (hasConflicts()) {
		throw new FeatureError(
			"Resolve the conflicts, add the files with `git add`, and run `add`, `remove` or `edit` again with --continue.",
		);
	}
}

function changeMessages(change: (messages: Messages, locale: string) => Messages): void {
	for (const path of globSync("i18n/messages/*.json")) {
		writeJson(path, change(readJson(path) as Messages, basename(path, ".json")));
	}
}

function changeScripts(change: (scripts: Record<string, string>) => Record<string, string>): void {
	const packageJson = readJson("package.json") as PackageJson;
	/** Formatting sorts them. */
	writeJson("package.json", { ...packageJson, scripts: change(packageJson.scripts) });
}

function install(name: string, feature: Feature, template: Template, commit: string): void {
	changeMessages((messages, locale) => {
		const added = feature.messages[locale];

		if (added == null && feature.messages.en != null) {
			process.stdout.write(`Translate the new messages for ${locale}, which are in English.\n`);
		}

		return addMessages(messages, added ?? feature.messages.en ?? {});
	});
	changeScripts((scripts) => {
		return { ...scripts, ...feature.scripts };
	});

	if (feature.dependencies.length > 0) {
		pnpm("add", ...feature.dependencies);
	}
	if (feature.devDependencies.length > 0) {
		pnpm("add", "--save-dev", ...feature.devDependencies);
	}

	prepare();

	const features = [...template.features, name].toSorted();
	writeJson(templatePath, { ...template, commit, features } satisfies Template);
	git(["add", "--all"]);
}

function add(name: string, isContinue: boolean): void {
	const template = readTemplate();
	const commit = getTemplateCommit(template);
	const feature = readFeature(commit, name);

	if (template.features.includes(name)) {
		throw new FeatureError(`${name} was already added.`);
	}

	if (!isContinue) {
		assertCleanWorkingTree();
		mergeDifference(
			render(commit, template.features),
			render(commit, [...template.features, name]),
		);
	}

	assertNoConflicts();
	install(name, feature, template, commit);

	const steps = [...feature.steps];

	if (git(["diff", "--cached", "--name-only", "HEAD", "--", ".env.local.example"]) !== "") {
		steps.unshift("Run `pnpm run env:sync`, which adds the new variables to `.env.local`.");
	}

	process.stdout.write(
		`Added ${name}. What is left to do:\n${steps.map((step) => `- ${step}\n`).join("")}`,
	);
}

function remove(name: string, isContinue: boolean): void {
	const template = readTemplate();

	if (!template.features.includes(name)) {
		throw new FeatureError(
			`Expected the name of a feature which was added: ${template.features.join(", ")}.`,
		);
	}

	const commit = getTemplateCommit(template);
	const feature = readFeature(commit, name);
	const features = template.features.filter((other) => other !== name);

	if (!isContinue) {
		assertCleanWorkingTree();
		mergeDifference(render(commit, template.features), render(commit, features));
	}

	assertNoConflicts();

	/** The template, or another feature, can have added the same ones. */
	const original = readCommittedJson(commit, "package.json") as PackageJson;
	const others = features.map((other) => readFeature(commit, other));
	const keptPackages = new Set([
		...Object.keys(original.dependencies),
		...Object.keys(original.devDependencies),
		...others
			.flatMap((other) => other.dependencies.concat(other.devDependencies))
			.map((dependency) => getPackageName(dependency)),
	]);
	const current = readJson("package.json") as PackageJson;
	const packages = feature.dependencies
		.concat(feature.devDependencies)
		.map((dependency) => getPackageName(dependency))
		.filter(
			(dependency) =>
				!keptPackages.has(dependency) &&
				(Object.hasOwn(current.dependencies, dependency) ||
					Object.hasOwn(current.devDependencies, dependency)),
		);

	/** Locales which the template does not have were added in English. */
	changeMessages((messages, locale) =>
		removeMessages(messages, feature.messages[locale] ?? feature.messages.en ?? {}),
	);
	changeScripts((scripts) =>
		Object.fromEntries(
			Object.entries(scripts).filter(
				([script]) =>
					!Object.hasOwn(feature.scripts, script) || Object.hasOwn(original.scripts, script),
			),
		),
	);

	if (packages.length > 0) {
		pnpm("remove", ...packages);
	}

	prepare();

	writeJson(templatePath, { ...template, features } satisfies Template);
	git(["add", "--all"]);

	process.stdout.write(`Removed ${name}.\n`);
}

function pick(hashes: Array<string>): void {
	if (hashes.length === 0) {
		throw new FeatureError("Expected at least one commit of the template.");
	}

	assertCleanWorkingTree();

	const template = readTemplate();
	const paths = template.features.map((name) => `features/${name}/feature.json`);
	const commits: Array<string> = [];

	for (const hash of hashes) {
		getTemplateCommit({ ...template, commit: hash });

		const original = git(["rev-parse", `${hash}^{commit}`]);
		const commit = renderCommit(original, template.features);

		if (commit == null) {
			process.stdout.write(`Skipping ${hash}, which changes nothing in this app.\n`);
			continue;
		}

		commits.push(commit);

		const difference =
			paths.length > 0 ? git(["diff", `${original}^`, original, "--", ...paths]) : "";

		if (difference !== "") {
			process.stdout.write(`Make these changes of ${hash} by hand:\n${difference}\n`);
		}
	}

	if (commits.length > 0 && !tryGit(["cherry-pick", ...commits])) {
		throw new FeatureError(
			"Continue like after `git cherry-pick`, with `git cherry-pick --continue` or `--skip`.",
		);
	}
}

/** Updates the generated types, because `pnpm add` and `pnpm remove` don't run it. */
function prepare(): void {
	pnpm("run", "postinstall");
}

/** Copies the files of a feature to their real paths. */
function copyFiles(directory: string): void {
	/** Tracked files only, because globs leave out names which start with a dot. */
	const paths = splitEntries(git(["ls-files", "-z", "--", `${directory}/`])).map((path) =>
		path.slice(directory.length + 1),
	);
	const existing = paths.filter((path) => existsSync(path));

	if (existing.length > 0) {
		throw new FeatureError(
			`Nothing was changed, because the template now has these files: ${existing.join(", ")}.`,
		);
	}

	for (const path of paths) {
		mkdirSync(dirname(path), { recursive: true });
		copyFileSync(join(directory, path), path);
	}
}

/** Not based on a commit, like `add`, because the patch can be outdated after the template changed. */
function edit(name: string, isContinue: boolean): void {
	if (!/^[a-z][a-z-]*$/.test(name)) {
		throw new FeatureError("Expected a name in lowercase, like `my-feature`.");
	}

	const template = readTemplate();
	const commit = getTemplateCommit(template);
	const isNew = !getFeatureNames(commit).includes(name);
	const directory = `features/${name}`;

	if (!isContinue) {
		assertCleanWorkingTree();
		copyFiles(`${directory}/files`);

		const patchPath = `${directory}/changes.patch`;

		if (existsSync(patchPath) && !tryGit(["apply", "--index", "--3way", patchPath])) {
			assertNoConflicts();
			throw new FeatureError(
				`The patch of ${name} could not be merged. See the errors of git above.`,
			);
		}
	}

	assertNoConflicts();

	const feature = isNew
		? {
				description: "",
				steps: [],
				dependencies: [],
				devDependencies: [],
				scripts: {},
				messages: {},
			}
		: readFeature(commit, name);

	if (isNew) {
		mkdirSync(directory, { recursive: true });
		writeJson(`${directory}/feature.json`, feature);
	}

	install(name, feature, template, commit);

	process.stdout.write(
		`Change ${name}, and its description and steps in \`${directory}/feature.json\`. Then run \`pnpm run feature save ${name}\`.\n`,
	);
}

/** New files, and changed files of the template. */
function getChanges(): { added: Array<string>; changed: Array<string> } {
	const fields = splitEntries(
		git(["diff", "--cached", "--name-status", "--no-renames", "-z", "HEAD"]),
	);
	const added: Array<string> = [];
	const changed: Array<string> = [];

	for (let index = 0; index + 1 < fields.length; index += 2) {
		const path = fields[index + 1]!;

		if (!isExcluded(path)) {
			(fields[index] === "A" ? added : changed).push(path);
		}
	}

	return { added, changed };
}

function save(name: string): void {
	assertNoConflicts();

	const template = readTemplate();
	const committed = v.parse(templateSchema, readCommittedJson("HEAD", templatePath));

	/** `edit` records the feature last, so its dependencies and messages would otherwise be missing. */
	if (!template.features.includes(name) || committed.features.includes(name)) {
		throw new FeatureError(
			`Nothing was saved. Run \`pnpm run feature edit ${name}\` first, or finish it with --continue.`,
		);
	}

	const directory = `features/${name}`;
	const { description, steps } = v.parse(
		v.object({ description: v.string(), steps: v.array(v.string()) }),
		readJson(`${directory}/feature.json`),
	);
	const previous = readCommittedJson("HEAD", "package.json") as PackageJson;
	const current = readJson("package.json") as PackageJson;

	function getAddedPackages(field: "dependencies" | "devDependencies"): Array<string> {
		return Object.entries(getAdded(previous[field], current[field])).map((entry) =>
			entry.join("@"),
		);
	}

	const feature: Feature = {
		description,
		steps,
		dependencies: getAddedPackages("dependencies"),
		devDependencies: getAddedPackages("devDependencies"),
		scripts: getAdded(previous.scripts, current.scripts),
		messages: Object.fromEntries(
			globSync("i18n/messages/*.json")
				.toSorted()
				.map((path) => [
					basename(path, ".json"),
					getAddedMessages(readCommittedJson("HEAD", path) as Messages, readJson(path) as Messages),
				]),
		),
	};

	git(["add", "--all"]);

	const { added, changed } = getChanges();

	if (added.length === 0 && changed.length === 0) {
		throw new FeatureError("There are no changes to save.");
	}

	const others = git([
		"diff",
		"--cached",
		"--name-only",
		"HEAD",
		"--",
		"features/",
		`:(exclude)${directory}/`,
	]);

	if (others !== "") {
		throw new FeatureError(`Nothing was saved, because other features have changes:\n${others}`);
	}

	const saved = mkdtempSync(join(tmpdir(), "feature-"));

	try {
		for (const path of added) {
			mkdirSync(dirname(join(saved, "files", path)), { recursive: true });
			copyFileSync(path, join(saved, "files", path));
		}
		if (changed.length > 0) {
			/** Independent of the git config of the user, like `diff.mnemonicPrefix`. */
			const options = [
				"--binary",
				"--no-color",
				"--no-ext-diff",
				"--no-renames",
				"--src-prefix=a/",
				"--dst-prefix=b/",
			];
			const paths = changed.map((path) => `:(literal)${path}`);
			writeFileSync(
				join(saved, "changes.patch"),
				gitBuffer(["diff", "--cached", "HEAD", ...options, "--", ...paths]),
			);
		}

		git(["read-tree", "--reset", "-u", "HEAD"]);
		rmSync(directory, { recursive: true, force: true });
		cpSync(saved, directory, { recursive: true });
	} finally {
		rmSync(saved, { recursive: true });
	}

	writeJson(`${directory}/feature.json`, feature);
	pnpm("install");

	process.stdout.write(`Saved ${name} to \`${directory}/\`, and reverted its changes.\n`);
}

function list(): void {
	const template = readTemplate();
	const commit = getTemplateCommit(template);

	for (const name of getFeatureNames(commit)) {
		const status = template.features.includes(name) ? " (added)" : "";
		process.stdout.write(`${name}${status}: ${readFeature(commit, name).description}\n`);
	}
}

function run(): void {
	const { positionals, values } = parseArgs({
		allowPositionals: true,
		options: { continue: { type: "boolean", default: false } },
	});
	const [command, name = ""] = positionals;

	switch (command) {
		case "list": {
			list();
			break;
		}
		case "add": {
			add(name, values.continue);
			break;
		}
		case "remove": {
			remove(name, values.continue);
			break;
		}
		case "pick": {
			pick(positionals.slice(1));
			break;
		}
		case "edit": {
			edit(name, values.continue);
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
