<script lang="ts" setup>
import { useTranslations } from "#/app/composables/use-translations.ts";
import { socialMediaLinks } from "#/app/config/social-media.config.ts";
import { Icon, NuxtLink } from "#components";

const t = useTranslations();
</script>

<template>
	<ul :aria-label="t('SocialMediaLinks.label')" class="-mx-1 flex flex-wrap gap-1" role="list">
		<li v-for="{ href, icon, kind } of socialMediaLinks" :key="kind">
			<NuxtLink class="block p-1" :href="href" :title="t(`SocialMediaLinks.links.${kind}`)">
				<!-- Svg icons are in the server-rendered html, and visible in forced colors mode. -->
				<Icon aria-hidden="true" class="block size-5" mode="svg" :name="icon" />
				<span class="sr-only">{{ t(`SocialMediaLinks.links.${kind}`) }}</span>
			</NuxtLink>
		</li>
	</ul>
</template>
