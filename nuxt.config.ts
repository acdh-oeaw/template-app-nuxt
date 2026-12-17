import { createResolver } from "@nuxt/kit";
import tailwindcss from "@tailwindcss/vite";
import { defineNuxtConfig } from "nuxt/config";

import { defaultLocale, files } from "#/app/config/i18n.config.ts";
import { app, site } from "#/config/environment.ts";
import i18nNitroResolve from "#/config/i18n-nitro-resolve.ts";
import imprintPrerender from "#/config/imprint-prerender.ts";
import siteMetadata from "#/config/site-metadata.ts";

/**
 * Supported browsers. Vite's "baseline-widely-available" default, with firefox 128 for tailwind v4.
 *
 * @see {@link https://vite.dev/config/build-options#build-target}
 * @see {@link https://tailwindcss.com/docs/compatibility}
 */
const browserTargets = {
	chrome: "111",
	edge: "111",
	firefox: "128",
	safari: "16.4",
	ios: "16.4",
};

const buildTarget = Object.entries(browserTargets).map(([browser, version]) => {
	return `${browser}${version}`;
});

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
	appConfig: {
		app,
		site: { baseUrl: site.baseUrl },
	},
	colorMode: {
		classSuffix: "",
		dataValue: "ui-color-scheme",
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
		/**
		 * The default layout wraps pages in an error boundary. Let errors thrown during server
		 * rendering reach `error.vue`, so e.g. a 404 page responds with a 404 status code.
		 */
		ssrErrorBoundary: false,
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
		i18nNitroResolve,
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
	routeRules:
		site.bots === "enabled" ? {} : { "/**": { headers: { "x-robots-tag": "noindex, nofollow" } } },
	typescript: {
		shim: false,
		strict: true,
		typeCheck: "dev",
		tsConfig: {
			include: [
				"../*.config.ts",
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
