<script lang="ts" setup>
import { computed } from "vue";

import ColorSchemeSwitcher from "#/app/components/color-scheme-switcher.vue";
import SocialMediaLinks from "#/app/components/social-media-links.vue";
import { useTranslations } from "#/app/composables/use-translations.ts";
import type { NuxtLinkProps } from "#app";
import { ClientOnly, NuxtLinkLocale } from "#components";

const t = useTranslations();

const links = computed(
	() =>
		({
			imprint: { href: { path: "/imprint" }, label: t("AppFooter.links.imprint") },
		}) satisfies Record<string, { href: NuxtLinkProps["href"]; label: string }>,
);
</script>

<template>
	<footer class="border-t border-neutral-200 dark:border-neutral-700">
		<div class="container flex flex-wrap items-center justify-between gap-4 py-8">
			<nav :aria-label="t('AppFooter.navigation-secondary')">
				<ul class="flex items-center gap-4" role="list">
					<li v-for="(link, key) of links" :key="key">
						<NuxtLinkLocale :href="link.href">
							{{ link.label }}
						</NuxtLinkLocale>
					</li>
				</ul>
			</nav>

			<SocialMediaLinks />

			<!-- The stored color scheme is only known in the browser. -->
			<ClientOnly>
				<ColorSchemeSwitcher />
				<template #fallback>
					<!-- Has the size of the switcher, so that the footer does not shift. -->
					<div class="h-8.5 w-23.5" />
				</template>
			</ClientOnly>
		</div>
	</footer>
</template>
