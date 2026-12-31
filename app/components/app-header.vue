<script lang="ts" setup>
import { MenuIcon, XIcon } from "@lucide/vue";
import { computed, ref, useTemplateRef, watch } from "vue";

import LocaleSwitcher from "#/app/components/locale-switcher.vue";
import MainNavigation from "#/app/components/main-navigation.vue";
import MobileNavigation from "#/app/components/mobile-navigation.vue";
import CollapsiblePanel from "#/app/components/ui/collapsible-panel.vue";
import CollapsibleTrigger from "#/app/components/ui/collapsible-trigger.vue";
import Collapsible from "#/app/components/ui/collapsible.vue";
import { useTranslations } from "#/app/composables/use-translations.ts";
import type { NavigationItems } from "#/app/types/navigation.ts";
import { useRoute } from "#app";
import { NuxtLinkLocale } from "#components";

const t = useTranslations();
const route = useRoute();

const links = computed(
	() =>
		({
			home: { type: "link", href: { path: "/" }, label: t("AppHeader.links.home") },
			info: {
				type: "menu",
				label: t("AppHeader.links.info"),
				items: {
					imprint: {
						type: "link",
						href: { path: "/imprint" },
						label: t("AppHeader.links.imprint"),
					},
					separator: { type: "separator" },
					publisher: {
						type: "link",
						href: "https://www.oeaw.ac.at/acdh",
						label: t("AppHeader.links.publisher"),
					},
				},
			},
		}) satisfies NavigationItems,
);

const isMenuOpen = ref(false);
const menuButton = useTemplateRef("menu-button");

function closeMenu() {
	isMenuOpen.value = false;
}

function onNavigationClick(event: MouseEvent) {
	if (event.target instanceof Element && event.target.closest("a") != null) {
		closeMenu();
	}
}

function onEscape() {
	if (isMenuOpen.value) {
		closeMenu();
		menuButton.value?.$el.focus();
	}
}

/** Also when going back in the history. */
watch(() => route.fullPath, closeMenu);
</script>

<template>
	<header class="border-b border-neutral-200 dark:border-neutral-700">
		<!-- Not modal, because it moves the page down instead of covering it. -->
		<Collapsible
			v-model:open="isMenuOpen"
			class="text-sm text-neutral-600 dark:text-neutral-400"
			@keydown.esc="onEscape"
		>
			<div
				class="container flex flex-wrap items-center gap-x-8 gap-y-3 py-4 pointer-coarse:gap-y-5"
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

				<MainNavigation
					class="max-lg:hidden noscript:hidden"
					:items="links"
					:label="t('AppHeader.navigation-main')"
				/>

				<LocaleSwitcher class="ms-auto" />

				<CollapsibleTrigger
					ref="menu-button"
					class="touch-target -m-1.5 p-1.5 hover:text-neutral-950 lg:hidden dark:hover:text-white noscript:hidden"
				>
					<component :is="isMenuOpen ? XIcon : MenuIcon" aria-hidden="true" class="size-5" />
					<span class="sr-only">{{ t("AppHeader.menu") }}</span>
				</CollapsibleTrigger>
			</div>

			<CollapsiblePanel class="lg:not-noscript:hidden">
				<!-- Links to the current page, or to another website, don't change the route. -->
				<MobileNavigation
					class="container pb-4"
					:items="links"
					:label="t('AppHeader.navigation-main')"
					@click="onNavigationClick"
				/>
			</CollapsiblePanel>
		</Collapsible>
	</header>
</template>
