<script lang="ts" setup>
import { useLocale } from "#/app/composables/use-locale.ts";
import { useTranslations } from "#/app/composables/use-translations.ts";
import { files as locales } from "#/app/config/i18n.config.ts";
import { useRoute } from "#app";
import { NuxtLink } from "#components";
import { useSwitchLocalePath } from "#imports";

const currentLocale = useLocale();
const t = useTranslations();
const switchLocalePath = useSwitchLocalePath();
const route = useRoute();
</script>

<template>
	<nav :aria-label="t('LocaleSwitcher.label')">
		<ul class="flex items-center gap-3 pointer-coarse:gap-6.5" role="list">
			<li v-for="{ code, name } of locales" :key="code">
				<!-- The current locale is a link as well, so the focused element is kept when switching. -->
				<NuxtLink
					:aria-current="code === currentLocale ? 'page' : undefined"
					class="touch-target -mx-1.5 -my-1 inline-block px-1.5 py-1 underline-offset-4 hover:text-neutral-950 dark:hover:text-white aria-current-page:text-neutral-950 aria-current-page:underline dark:aria-current-page:text-white"
					:href="{ path: switchLocalePath(code), query: route.query }"
					:hreflang="code"
					:lang="code"
				>
					<!-- The visible text is part of the accessible name, so it works with voice control. -->
					{{ code.toUpperCase() }} <span class="sr-only">{{ name }}</span>
				</NuxtLink>
			</li>
		</ul>
	</nav>
</template>
