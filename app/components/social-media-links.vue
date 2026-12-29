<script lang="ts" setup>
import { computed } from "vue";

import { useTranslations } from "#/app/composables/use-translations.ts";
import { socialMediaIcons, socialMediaLinks } from "#/app/config/social-media.config.ts";
import { Icon, NuxtLink } from "#components";

const t = useTranslations();

/** The labels have the names, because both can have a link with the same name, like "GitHub". */
const profiles = computed(() =>
	[
		{ id: "project", name: t("DefaultLayout.meta.title"), links: socialMediaLinks.project },
		{ id: "publisher", name: t("DefaultLayout.meta.publisher"), links: socialMediaLinks.publisher },
	].filter(({ links }) => links.length > 0),
);
</script>

<template>
	<ul
		v-for="{ id, links, name } of profiles"
		:key="id"
		:aria-label="t('SocialMediaLinks.label', { name })"
		class="-mx-1 flex flex-wrap gap-1"
		role="list"
	>
		<li v-for="{ href, kind } of links" :key="href">
			<NuxtLink class="block p-1" :href="href" :title="t(`SocialMediaLinks.links.${kind}`)">
				<!-- Svg icons are in the server-rendered html, and visible in forced colors mode. -->
				<Icon aria-hidden="true" class="block size-5" mode="svg" :name="socialMediaIcons[kind]" />
				<span class="sr-only">{{ t(`SocialMediaLinks.links.${kind}`) }}</span>
			</NuxtLink>
		</li>
	</ul>
</template>
