interface Variable {
	name: string;
	/** With the comments directly above it. */
	lines: Array<string>;
}

interface Section {
	heading: Array<string>;
	variables: Array<Variable>;
}

const headingRule = /^# =+$/;

/** Also matches variables which are commented out. */
function getVariableName(line: string): string | undefined {
	return /^\s*(?:#\s*)?(?:export\s+)?(?<name>[A-Z][A-Z0-9_]*)\s*=/.exec(line)?.groups?.name;
}

function getSections(example: string): Array<Section> {
	const lines = example.split(/\r?\n/);
	const sections: Array<Section> = [{ heading: [], variables: [] }];
	let comments: Array<string> = [];

	for (let index = 0; index < lines.length; index++) {
		const line = lines[index]!;
		const name = getVariableName(line);

		if (headingRule.test(line) && headingRule.test(lines[index + 2] ?? "")) {
			sections.push({ heading: [...lines.slice(index, index + 3), ""], variables: [] });
			comments = [];
			index += 2;
		} else if (name != null) {
			sections.at(-1)!.variables.push({ name, lines: [...comments, line] });
			comments = [];
		} else if (line.startsWith("#")) {
			comments.push(line);
		} else {
			comments = [];
		}
	}

	return sections;
}

/**
 * Returns the variables of the example which the content of an env file does not have, also not
 * commented out, and the text to append to it.
 */
export function getMissingVariables(
	example: string,
	content: string,
): { names: Array<string>; text: string } {
	const existing = new Set(content.split(/\r?\n/).map((line) => getVariableName(line)));
	const names: Array<string> = [];
	const blocks: Array<string> = [];

	for (const { heading, variables } of getSections(example)) {
		const missing = variables.filter(({ name }) => !existing.has(name));

		if (missing.length === 0) {
			continue;
		}

		names.push(...missing.map(({ name }) => name));
		/** The file already has the heading when it has other variables of the section. */
		const lines = missing.length === variables.length ? [...heading] : [];
		blocks.push([...lines, ...missing.flatMap((variable) => variable.lines)].join("\n"));
	}

	return { names, text: blocks.map((block) => `\n${block}\n`).join("") };
}
