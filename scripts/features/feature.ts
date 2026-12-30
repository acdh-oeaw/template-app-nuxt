import * as v from "valibot";

/** Expected, so only its message is printed. */
export class FeatureError extends Error {
	override readonly name = "FeatureError";
}

export interface Messages {
	[key: string]: Messages | string;
}

const messagesSchema: v.GenericSchema<Messages> = v.record(
	v.string(),
	v.union([v.string(), v.lazy(() => messagesSchema)]),
);

const packages = v.array(
	v.pipe(
		v.string(),
		v.regex(/^(?:@[^/@\s]+\/)?[^/@\s]+@\S+$/, "Expected a package with a version range."),
	),
);

/** `features/<name>/feature.json`. `save` writes everything except for the description and steps. */
export const featureSchema = v.strictObject({
	description: v.pipe(v.string(), v.nonEmpty("Describe the feature.")),
	/** What is left to do after adding the feature, like setting a secret. */
	steps: v.array(v.pipe(v.string(), v.nonEmpty())),
	/** With the version range the feature was tested with, like `package@^1.0.0`. */
	dependencies: packages,
	devDependencies: packages,
	scripts: v.record(v.string(), v.string()),
	/** By locale. */
	messages: v.record(v.string(), messagesSchema),
});

export type Feature = v.InferOutput<typeof featureSchema>;

/** `config/template.json`. */
export const templateSchema = v.strictObject({
	repository: v.pipe(v.string(), v.url()),
	/** The commit the app was created from, or last updated to. `null` in the template. */
	commit: v.nullable(v.string()),
	/**
	 * The features which were added from `features/` of the template. Older apps don't have this
	 * field.
	 */
	features: v.optional(v.array(v.string()), []),
});

export type Template = v.InferOutput<typeof templateSchema>;

export interface PackageJson {
	dependencies: Record<string, string>;
	devDependencies: Record<string, string>;
	scripts: Record<string, string>;
}

/** Without the version range, like `@scope/package` for `@scope/package@^1.0.0`. */
export function getPackageName(dependency: string): string {
	return dependency.replace(/(?<=.)@.*$/, "");
}

/** Returns the entries which are not in the previous ones. */
export function getAdded(
	previous: Record<string, string>,
	current: Record<string, string>,
): Record<string, string> {
	return Object.fromEntries(
		Object.entries(current).filter(([key]) => !Object.hasOwn(previous, key)),
	);
}

/** These are changed with the values in `feature.json`, or only concern the template. */
const excludedPaths = [
	"config/template.json",
	"features/",
	"i18n/messages/",
	"package.json",
	"pnpm-lock.yaml",
];

export function isExcluded(path: string): boolean {
	return excludedPaths.some((excluded) =>
		excluded.endsWith("/") ? path.startsWith(excluded) : path === excluded,
	);
}

/** Apps don't have these, so changes to them are not picked. */
export const templatePaths = [
	".agents/skills/template-setup/",
	"config/template.json",
	"features/",
	"tests/available-features.test.ts",
];

export function getPatchedPaths(patch: string): Array<string> {
	return Array.from(
		patch.matchAll(/^diff --git a\/(?<path>.+) b\/\k<path>$/gm),
		(match) => match.groups!.path!,
	);
}
