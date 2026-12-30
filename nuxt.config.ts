import { createResolver } from "@nuxt/kit";
import tailwindcss from "@tailwindcss/vite";
import { defineNuxtConfig } from "nuxt/config";

import { defaultLocale, files } from "#/app/config/i18n.config.ts";
import { app, site } from "#/config/environment.ts";
import imprintPrerender from "#/config/imprint-prerender.ts";
import siteMetadata from "#/config/site-metadata.ts";

/**
 * Supported browsers. Baseline widely available on 2026-12-08, and firefox 128 for tailwind v4.
 *
 * @see {@link https://vite.dev/config/build-options#build-target}
 * @see {@link https://web.dev/baseline}
 * @see {@link https://tailwindcss.com/docs/compatibility}
 */
const browserTargets = {
	chrome: "125",
	edge: "125",
	firefox: "128",
	safari: "17.5",
	ios: "17.5",
};

const buildTarget = Object.entries(browserTargets).map(
	([browser, version]) => `${browser}${version}`,
);

/** Lightning css encodes versions as `(major << 16) | (minor << 8) | patch`. */
const lightningcssTargets = Object.fromEntries(
	Object.entries(browserTargets).map(([browser, version]) => {
		const [major = 0, minor = 0, patch = 0] = version.split(".").map(Number);
		return [browser === "ios" ? "ios_saf" : browser, (major << 16) | (minor << 8) | patch];
	}),
);

// oxlint-disable-next-line typescript/unbound-method
const { resolve: fromRoot } = createResolver(import.meta.url);

export default defineNuxtConfig({
	$env: {
		/** Keeps the build for the end-to-end tests apart from the dev server and regular builds. */
		e2e: {
			buildDir: ".e2e/nuxt",
			nitro: { output: { dir: fromRoot("./.e2e/output") } },
		},
	},
	appConfig: {
		app,
		site: { baseUrl: site.baseUrl },
	},
	colorMode: {
		classSuffix: "",
		dataValue: "color-scheme",
	},
	compatibilityDate: "2026-11-11",
	components: { dirs: [] },
	css: [
		"@fontsource-variable/inter/standard.css",
		"@fontsource-variable/inter/standard-italic.css",
		fromRoot("./app/styles/index.css"),
	],
	devtools: {
		enabled: true,
	},
	experimental: {
		inlineRouteRules: true,
		staticRoutes: true,
	},
	future: {
		compatibilityVersion: 5,
	},
	i18n: {
		baseUrl: site.baseUrl,
		defaultLocale,
		detectBrowserLanguage: {
			redirectOn: "root",
		},
		experimental: {
			typedOptionsAndMessages: "default",
		},
		langDir: "messages",
		locales: files,
		strategy: "prefix",
	},
	imports: {
		autoImport: false,
		scan: false,
	},
	modules: [
		"@nuxt/fonts",
		"@nuxt/hints",
		"@nuxt/icon",
		"@nuxt/image",
		"@nuxt/scripts",
		"@nuxtjs/color-mode",
		"@nuxtjs/i18n",
		"@vueuse/nuxt",
		imprintPrerender,
		siteMetadata({
			...site,
			// Return concrete localized paths for dynamic pages when the app has indexable content.
			dynamicSitemapPaths: () => [],
		}),
	],
	nitro: {
		// Traefik handles response compression at the ingress.
		compressPublicAssets: false,
	},
	/** Defaults of what `NUXT_*` variables set when the server starts. */
	runtimeConfig: {
		/** Also sent to the browser. */
		public: {},
	},
	routeRules: {
		"/**": {
			headers: {
				/**
				 * Does not limit scripts, which would need a nonce for inline scripts. To allow another
				 * site to embed the app, add it to `frame-ancestors`.
				 */
				"content-security-policy": "base-uri 'self'; frame-ancestors 'self'; object-src 'none'",
				"referrer-policy": "strict-origin-when-cross-origin",
				"x-content-type-options": "nosniff",
				...(site.bots === "enabled" ? {} : { "x-robots-tag": "noindex, nofollow" }),
			},
		},
		/** Keep serving the imprint when the imprint service is temporarily unavailable. */
		"/api/imprint/**": { swr: 3600 },
	},
	/**
	 * Publishes requests and `useAsyncData` calls to diagnostics channels, see
	 * `server/utils/tracing.ts`.
	 */
	tracingChannel: {
		db0: false,
		unstorage: false,
	},
	typescript: {
		shim: false,
		strict: true,
		typeCheck: "dev",
		tsConfig: {
			include: [
				"../*.config.ts",
				"../config/**/*.ts",
				"../i18n/*.config.ts",
				"../e2e/**/*.ts",
				"../scripts/**/*.ts",
				"../server/**/*.ts",
				"../tests/**/*.ts",
			],
		},
	},
	vite: {
		build: {
			cssMinify: "lightningcss",
			target: buildTarget,
		},
		css: {
			lightningcss: {
				targets: lightningcssTargets,
			},
			transformer: "lightningcss",
		},
		plugins: [tailwindcss()],
	},
});
