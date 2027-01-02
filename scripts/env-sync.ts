import { appendFileSync, copyFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { getMissingVariables } from "#/scripts/env/get-missing-variables.ts";

const examplePath = ".env.local.example";
const path = ".env.local";

process.chdir(join(import.meta.dirname, ".."));

if (existsSync(path)) {
	const content = readFileSync(path, "utf-8");
	const { names, text } = getMissingVariables(readFileSync(examplePath, "utf-8"), content);

	if (names.length > 0) {
		appendFileSync(path, content === "" || content.endsWith("\n") ? text : `\n${text}`);
		process.stdout.write(`Added to ${path}: ${names.join(", ")}.\n`);
	} else {
		process.stdout.write(`${path} has all variables of ${examplePath}.\n`);
	}
} else {
	copyFileSync(examplePath, path);
	process.stdout.write(`Created ${path}. Set the required variables which are commented out.\n`);
}
