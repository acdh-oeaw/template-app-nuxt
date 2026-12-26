import * as v from "valibot";

const httpUrl = v.pipe(v.string(), v.url(), v.regex(/^https?:\/\//i));
const optionalUrl = v.optional(v.union([v.literal(""), httpUrl]), "");
const optionalId = v.optional(v.pipe(v.string(), v.regex(/^(?:[1-9]\d*)?$/)), "");
const toggle = v.optional(v.picklist(["disabled", "enabled"]), "disabled");

const schema = v.object({
	NUXT_PUBLIC_APP_BASE_URL: httpUrl,
	NUXT_PUBLIC_APP_BOTS: toggle,
	NUXT_PUBLIC_APP_GOOGLE_SITE_VERIFICATION: v.optional(v.string(), ""),
	NUXT_PUBLIC_APP_IMPRINT_CUSTOM_CONFIG: toggle,
	NUXT_PUBLIC_APP_IMPRINT_SERVICE_BASE_URL: httpUrl,
	NUXT_PUBLIC_APP_MATOMO_BASE_URL: optionalUrl,
	NUXT_PUBLIC_APP_MATOMO_ID: optionalId,
	NUXT_PUBLIC_APP_SERVICE_ID: v.pipe(
		v.string("Set NUXT_PUBLIC_APP_SERVICE_ID in .env.local or the build environment."),
		v.toNumber(),
		v.safeInteger("Expected a safe integer for the Redmine issue number."),
		v.minValue(1, "The Redmine issue number must be at least 1."),
	),
});

/** Unset GitHub variables are passed as empty strings. */
function emptyToUndefined(value: string | undefined): string | undefined {
	return value === "" ? undefined : value;
}

const result = v.safeParse(schema, {
	...process.env,
	NUXT_PUBLIC_APP_BOTS: emptyToUndefined(process.env.NUXT_PUBLIC_APP_BOTS),
	NUXT_PUBLIC_APP_IMPRINT_CUSTOM_CONFIG: emptyToUndefined(
		process.env.NUXT_PUBLIC_APP_IMPRINT_CUSTOM_CONFIG,
	),
	NUXT_PUBLIC_APP_SERVICE_ID: emptyToUndefined(process.env.NUXT_PUBLIC_APP_SERVICE_ID),
});
if (!result.success) {
	const issues = result.issues.map(
		(issue) => `${v.getDotPath(issue) ?? "settings"}: ${issue.message}`,
	);
	throw new Error(`Invalid application build settings:\n${issues.join("\n")}`);
}

const env = result.output;

export const site = {
	baseUrl: env.NUXT_PUBLIC_APP_BASE_URL,
	bots: env.NUXT_PUBLIC_APP_BOTS,
};

export const app = {
	googleSiteVerification: env.NUXT_PUBLIC_APP_GOOGLE_SITE_VERIFICATION,
	imprintCustomConfig: env.NUXT_PUBLIC_APP_IMPRINT_CUSTOM_CONFIG,
	imprintServiceBaseUrl: env.NUXT_PUBLIC_APP_IMPRINT_SERVICE_BASE_URL,
	matomoBaseUrl: env.NUXT_PUBLIC_APP_MATOMO_BASE_URL,
	matomoId: env.NUXT_PUBLIC_APP_MATOMO_ID,
	serviceId: env.NUXT_PUBLIC_APP_SERVICE_ID,
};
