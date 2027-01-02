<script lang="ts" setup>
import { computed } from "vue";

import { useLocale } from "#/app/composables/use-locale.ts";
import { useTranslations } from "#/app/composables/use-translations.ts";
import { socialMediaIcons, socialMediaLinks } from "#/app/config/social-media.config.ts";
import { useRuntimeConfig } from "#app";
import { Icon, NuxtLink } from "#components";

const env = useRuntimeConfig();
const locale = useLocale();
const t = useTranslations();

const basePath = env.app.baseURL.replace(/\/$/, "");

function getHref(href: string) {
	return href.startsWith("/") ? `${basePath}/${locale.value}${href}` : href;
}

/** The labels have the names, because both can have a link with the same name, like "GitHub". */
const profiles = computed(() =>
	[
		{ id: "project", name: t("DefaultLayout.meta.title"), links: socialMediaLinks.project },
		{ id: "publisher", name: t("DefaultLayout.meta.publisher"), links: socialMediaLinks.publisher },
	].filter(({ links }) => links.length > 0),
);
</script>

<template>
	<div v-if="profiles.length > 0" class="grid gap-y-4">
		<div
			v-for="{ id, links, name } of profiles"
			:key="id"
			class="flex flex-col gap-x-8 gap-y-2 sm:flex-row sm:items-center sm:justify-between"
		>
			<p class="font-medium text-neutral-950 dark:text-white">{{ name }}</p>

			<ul
				:aria-label="t('SocialMediaLinks.label', { name })"
				class="-mx-1.5 flex flex-wrap gap-1 pointer-coarse:gap-3.5"
				role="list"
			>
				<li v-for="{ href, kind } of links" :key="href">
					<NuxtLink
						class="touch-target block p-1.5 hover:text-neutral-950 dark:hover:text-white"
						external
						:href="getHref(href)"
						:title="t(`SocialMediaLinks.links.${kind}`)"
					>
						<!-- Svg icons are in the server-rendered html, and visible in forced colors mode. -->
						<Icon
							aria-hidden="true"
							class="block size-4.5"
							mode="svg"
							:name="socialMediaIcons[kind]"
						/>
						<span class="sr-only">{{ t(`SocialMediaLinks.links.${kind}`) }}</span>
					</NuxtLink>
				</li>
			</ul>
		</div>
	</div>
</template>
