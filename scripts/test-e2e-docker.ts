import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));

function exec(command: string, args: Array<string>): string {
	return execFileSync(command, args, { cwd: projectRoot, encoding: "utf-8" }).trim();
}

/** Use the node.js and pnpm versions resolved from the `devEngines` ranges, like in CI. */
const buildArgs = {
	NODE_VERSION: process.versions.node,
	PNPM_VERSION: exec("pnpm", ["--version"]),
	/** Prints "Version x.y.z". */
	PLAYWRIGHT_VERSION: exec("pnpm", ["exec", "playwright", "--version"]).replace(/^Version /, ""),
};
for (const directory of ["e2e/snapshots", "playwright-report", "test-results"]) {
	mkdirSync(join(projectRoot, directory), { recursive: true });
}

const result = spawnSync(
	"docker",
	[
		"compose",
		"--file",
		"e2e/docker/compose.yaml",
		"run",
		"--build",
		"--rm",
		"e2e",
		...process.argv.slice(2),
	],
	{
		cwd: projectRoot,
		stdio: "inherit",
		env: {
			...process.env,
			...Object.fromEntries(
				Object.entries(buildArgs).map(([key, value]) => [key, process.env[key] ?? value]),
			),
			DOCKER_UID: process.env.DOCKER_UID ?? String(process.getuid?.() ?? 1000),
			DOCKER_GID: process.env.DOCKER_GID ?? String(process.getgid?.() ?? 1000),
		},
	},
);
if (result.error) {
	throw result.error;
}
process.exitCode = result.status ?? 1;
