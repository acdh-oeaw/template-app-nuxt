import assert from "node:assert/strict";
import { existsSync, globSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";

const root = join(import.meta.dirname, "..");

const files = globSync(["*.md", "docs/**/*.md", ".agents/**/*.md"], { cwd: root });

function read(file: string): string {
	return readFileSync(join(root, file), "utf-8");
}

/** Creates anchors like GitHub, except for repeated headings. */
function getAnchors(file: string): Set<string> {
	return new Set(
		Array.from(read(file).matchAll(/^#+ (.+)$/gm), ([, heading = ""]) =>
			heading
				.toLowerCase()
				.replaceAll(/[^\p{Letter}\p{Number}\- _]/gu, "")
				.replaceAll(" ", "-"),
		),
	);
}

void test("links in the documentation resolve", () => {
	const broken: Array<string> = [];

	for (const file of files) {
		for (const [, link = ""] of read(file).matchAll(/\]\(([^)\s]+)\)/g)) {
			if (/^[a-z]+:/.test(link)) {
				continue;
			}

			const [path = "", anchor] = link.split("#");
			const target = path === "" ? file : join(dirname(file), path);

			if (!existsSync(join(root, target)) || (anchor != null && !getAnchors(target).has(anchor))) {
				broken.push(`${file}: ${link}`);
			}
		}
	}

	assert.ok(files.includes("readme.md"));
	assert.deepEqual(broken, []);
});
