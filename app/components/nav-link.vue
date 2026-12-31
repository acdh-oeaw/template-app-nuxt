<script lang="ts" setup>
import { ArrowUpRightIcon } from "@lucide/vue";
import { computed } from "vue";

import { useTranslations } from "#/app/composables/use-translations.ts";
import type { NavigationLink } from "#/app/types/navigation.ts";
import { NuxtLink, NuxtLinkLocale } from "#components";

const { href } = defineProps<{ href: NavigationLink["href"] }>();

const t = useTranslations();

const isExternal = computed(() => typeof href === "string" && URL.canParse(href));
</script>

<template>
	<!--
		`NuxtLinkLocale` drops the `href` of links to other websites.
		@see https://github.com/nuxt-modules/i18n/issues/4293
	-->
	<component
		:is="isExternal ? NuxtLink : NuxtLinkLocale"
		class="underline-offset-4 hover:text-neutral-950 dark:hover:text-white aria-current-page:text-neutral-950 aria-current-page:underline dark:aria-current-page:text-white"
		:href="href"
	>
		<slot />
		<template v-if="isExternal">
			<ArrowUpRightIcon aria-hidden="true" class="ms-1 inline size-3.5 align-[-0.125em]" />
			<span class="sr-only">{{ t("NavLink.external") }}</span>
		</template>
	</component>
</template>
