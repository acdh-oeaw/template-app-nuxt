import { type ContentStorage, createCms } from "@acdh-oeaw/cms";
import {
	type AuthOptions,
	createAllowAllAuthorizer,
	createAllowlistAuthorizer,
	createCachedAuthorizer,
	createGitHubRepositoryAuthorizer,
} from "@acdh-oeaw/cms/auth";
import { createDevelopmentAuthProvider } from "@acdh-oeaw/cms/auth/development";
import { createGitHubAuthProvider } from "@acdh-oeaw/cms/auth/github";
import { createFilesystemStorage } from "@acdh-oeaw/cms/storage/filesystem";
import {
	createGitHubClient,
	createGitHubStorage,
	createStaticTokenProvider,
} from "@acdh-oeaw/cms/storage/github";
import { useRuntimeConfig } from "nuxt/server";

import { logger } from "#/server/utils/log.ts";
import { config } from "#/shared/cms/config.ts";
import site from "#site-metadata";

const { directory, editors, github, sessionSecret } = useRuntimeConfig().cms;

const client =
	github.repository !== ""
		? createGitHubClient({
				auth: createStaticTokenProvider(github.token),
				baseUrl: github.apiUrl,
				repository: github.repository,
			})
		: undefined;

function createStorage(): ContentStorage {
	if (client != null) {
		return createGitHubStorage({ client });
	}

	/** The build also starts the server, to prerender routes, but has no settings. */
	if (directory !== "" || import.meta.dev || import.meta.prerender === true) {
		return createFilesystemStorage({ root: directory !== "" ? directory : process.cwd() });
	}

	/** Changes in the container would be lost with the next deployment. */
	throw new Error("Set `NUXT_CMS_GITHUB_REPOSITORY` to the repository with the content.");
}

function createAuth(): AuthOptions {
	if (import.meta.dev && github.clientId === "") {
		return {
			authorizer: createAllowAllAuthorizer(),
			provider: createDevelopmentAuthProvider(),
			secret: "only-for-local-development-not-a-secret",
		};
	}

	/** Not checked with a schema, because its errors include the value, which would be logged. */
	if (github.clientId === "" || github.clientSecret === "") {
		throw new Error("Set `NUXT_CMS_GITHUB_CLIENT_ID` and `NUXT_CMS_GITHUB_CLIENT_SECRET`.");
	}
	if (sessionSecret.length < 32) {
		throw new Error("Set `NUXT_CMS_SESSION_SECRET` to at least 32 characters.");
	}

	return {
		authorizer:
			editors !== "" || client == null
				? createAllowlistAuthorizer({ editors: editors.split(",").map((login) => login.trim()) })
				: createCachedAuthorizer(createGitHubRepositoryAuthorizer(client), { ttl: 5 * 60 * 1000 }),
		provider: createGitHubAuthProvider({
			apiUrl: github.apiUrl,
			baseUrl: github.url,
			clientId: github.clientId,
			clientSecret: github.clientSecret,
		}),
		secret: sessionSecret,
	};
}

export const cms = createCms({
	auth: createAuth,
	baseUrl: site.baseUrl,
	config,
	logger: {
		error(message, error) {
			logger.error({ err: error }, message);
		},
		warn(message, error) {
			logger.warn({ err: error }, message);
		},
	},
	storage: createStorage(),
});
