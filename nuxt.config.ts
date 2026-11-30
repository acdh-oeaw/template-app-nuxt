import { createResolver } from "@nuxt/kit";
import tailwindcss from "@tailwindcss/vite";
import { defineNuxtConfig } from "nuxt/config";

import { defaultLocale, files } from "#/app/config/i18n.config.ts";
import { app, site } from "#/config/environment.ts";
import imprintPrerender from "#/config/imprint-prerender.ts";
import siteMetadata from "#/config/site-metadata.ts";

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
	routeRules:
		site.bots === "enabled"
			? {}
			: { "/**": { headers: { "x-robots-tag": "noindex, nofollow" } } },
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
		plugins: [tailwindcss()],
	},
});
