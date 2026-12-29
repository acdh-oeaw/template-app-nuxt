<script lang="ts" setup>
import { createUrl, isNonEmptyString } from "@acdh-oeaw/lib";
import inter from "@fontsource-variable/inter/files/inter-latin-standard-normal.woff2?url";
import type { WebSite, WithContext } from "schema-dts";
import { computed } from "vue";

import AppFooter from "#/app/components/app-footer.vue";
import AppHeader from "#/app/components/app-header.vue";
import ErrorBoundary from "#/app/components/error-boundary.vue";
import SkipLink from "#/app/components/skip-link.vue";
import { useLocale } from "#/app/composables/use-locale.ts";
import { useTranslations } from "#/app/composables/use-translations.ts";
import { openGraphImage } from "#/app/config/opengraph-image.config.ts";
import { socialMediaLinks } from "#/app/config/social-media.config.ts";
import { serializeJsonLd } from "#/app/utils/serialize-json-ld.ts";
import { useAppConfig, useHead, useRuntimeConfig } from "#app";
import { useLocaleHead, useLocalePath } from "#imports";

const env = useRuntimeConfig();
const { app, site } = useAppConfig();

const locale = useLocale();
const t = useTranslations();
const localePath = useLocalePath();

const basePath = env.app.baseURL.replace(/\/$/, "");

function withBasePath(pathname: string) {
	return `${basePath}${pathname}`;
}

const i18nHead = useLocaleHead();

useHead({
	htmlAttrs: {
		lang: computed(() => locale.value),
	},
	titleTemplate: computed(() => ["%s", t("DefaultLayout.meta.title")].join(" | ")),
	title: computed(() => t("DefaultLayout.meta.title")),
	link: computed(() => [
		{ href: withBasePath("/favicon.ico"), rel: "icon", sizes: "any" },
		{ href: withBasePath("/icon.svg"), rel: "icon", type: "image/svg+xml", sizes: "any" },
		{ href: withBasePath("/apple-icon.png"), rel: "apple-touch-icon" },
		{ href: withBasePath("/manifest.webmanifest"), rel: "manifest" },
		{ href: inter, rel: "preload", as: "font", type: "font/woff2", crossorigin: "anonymous" },
		...(i18nHead.value.link ?? []),
	]),
	meta: computed(() => {
		const meta = [
			{ name: "description", content: t("DefaultLayout.meta.description") },
			{ property: "og:type", content: "website" },
			{ property: "og:title", content: t("DefaultLayout.meta.title") },
			{ property: "og:site_name", content: t("DefaultLayout.meta.title") },
			{ property: "og:description", content: t("DefaultLayout.meta.description") },
			{
				property: "og:image",
				content: String(
					createUrl({
						baseUrl: site.baseUrl,
						pathname: withBasePath(`/${locale.value}/opengraph-image.png`),
					}),
				),
			},
			{ property: "og:image:alt", content: t("DefaultLayout.meta.title") },
			{ property: "og:image:type", content: openGraphImage.type },
			{ property: "og:image:width", content: String(openGraphImage.width) },
			{ property: "og:image:height", content: String(openGraphImage.height) },
			{ name: "twitter:card", content: "summary_large_image" },
			...(i18nHead.value.meta ?? []),
		];

		if (isNonEmptyString(app.googleSiteVerification)) {
			meta.push({
				name: "google-site-verification",
				content: app.googleSiteVerification,
			});
		}

		return meta;
	}),
	script: computed(() => {
		const jsonLd: WithContext<WebSite> = {
			"@context": "https://schema.org",
			"@type": "WebSite",
			name: t("DefaultLayout.meta.title"),
			description: t("DefaultLayout.meta.description"),
			url: String(
				createUrl({ baseUrl: site.baseUrl, pathname: withBasePath(localePath({ name: "index" })) }),
			),
			inLanguage: locale.value,
			publisher: {
				"@type": "Organization",
				name: t("DefaultLayout.meta.publisher"),
				sameAs: socialMediaLinks.map(({ href }) => href),
			},
		};

		return [{ type: "application/ld+json", innerHTML: serializeJsonLd(jsonLd) }];
	}),
});
</script>

<template>
	<div class="grid min-h-full grid-rows-[auto_1fr_auto]">
		<SkipLink target-id="main-content">
			{{ t("DefaultLayout.skip-to-main-content") }}
		</SkipLink>

		<AppHeader />
		<ErrorBoundary>
			<slot />
		</ErrorBoundary>
		<AppFooter />
	</div>
</template>
