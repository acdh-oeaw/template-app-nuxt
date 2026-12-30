import { execFileSync, spawnSync } from "node:child_process";

export interface GitOptions {
	env?: Record<string, string>;
	input?: Buffer | string;
}

function getOptions({ env, input }: GitOptions) {
	return { env: { ...process.env, ...env }, input, maxBuffer: 100 * 1024 * 1024 };
}

export function gitBuffer(args: Array<string>, options: GitOptions = {}): Buffer {
	return execFileSync("git", args, getOptions(options));
}

export function git(args: Array<string>, options: GitOptions = {}): string {
	return gitBuffer(args, options).toString("utf-8").trim();
}

/** Prints the output of git, and returns whether it succeeded. */
export function tryGit(args: Array<string>, options: GitOptions = {}): boolean {
	const result = spawnSync("git", args, {
		...getOptions(options),
		stdio: [options.input == null ? "ignore" : "pipe", "inherit", "inherit"],
	});

	return result.status === 0;
}

/** For output with `-z`, which does not quote paths. */
export function splitEntries(output: string): Array<string> {
	return output.split("\0").filter((entry) => entry !== "");
}

export function hasConflicts(): boolean {
	return git(["ls-files", "--unmerged"]) !== "";
}
