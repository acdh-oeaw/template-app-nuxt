<script lang="ts" setup>
import { computed } from "vue";

import LocaleSwitcher from "#/app/components/locale-switcher.vue";
import { useTranslations } from "#/app/composables/use-translations.ts";
import type { NuxtLinkProps } from "#app";
import { NuxtLinkLocale } from "#components";

const t = useTranslations();

const links = computed(
	() =>
		({
			home: { href: { path: "/" }, label: t("AppHeader.links.home") },
		}) satisfies Record<string, { href: NuxtLinkProps["href"]; label: string }>,
);
</script>

<template>
	<header class="border-b border-neutral-200 dark:border-neutral-700">
		<div
			class="container flex flex-wrap items-center gap-x-8 gap-y-3 py-4 text-sm text-neutral-600 dark:text-neutral-400 pointer-coarse:gap-y-5"
		>
			<NuxtLinkLocale
				class="touch-target flex items-center gap-2.5 text-base font-semibold text-neutral-950 dark:text-white"
				:href="{ path: '/' }"
			>
				<img
					alt=""
					class="h-7 w-6 dark:hidden"
					height="28"
					src="/assets/images/logo-light.svg"
					width="24"
				/>
				<img
					alt=""
					class="hidden h-7 w-6 dark:block"
					height="28"
					src="/assets/images/logo-dark.svg"
					width="24"
				/>
				{{ t("DefaultLayout.meta.title") }}
			</NuxtLinkLocale>

			<nav :aria-label="t('AppHeader.navigation-main')">
				<ul class="flex flex-wrap items-center gap-x-6 gap-y-2 pointer-coarse:gap-y-6" role="list">
					<li v-for="(link, key) of links" :key="key">
						<NuxtLinkLocale
							class="touch-target -my-1 inline-block py-1 underline-offset-4 hover:text-neutral-950 dark:hover:text-white aria-current-page:text-neutral-950 aria-current-page:underline dark:aria-current-page:text-white"
							:href="link.href"
						>
							{{ link.label }}
						</NuxtLinkLocale>
					</li>
				</ul>
			</nav>

			<LocaleSwitcher class="ms-auto" />
		</div>
	</header>
</template>
