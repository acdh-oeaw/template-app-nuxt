<script lang="ts" setup>
import { computed } from "vue";

import ColorSchemeSwitcher from "#/app/components/color-scheme-switcher.vue";
import SocialMediaLinks from "#/app/components/social-media-links.vue";
import { useTranslations } from "#/app/composables/use-translations.ts";
import type { NuxtLinkProps } from "#app";
import { ClientOnly, NuxtLinkLocale } from "#components";

const t = useTranslations();

const year = new Date().getFullYear();

const links = computed(
	() =>
		({
			accessibility: {
				href: { path: "/accessibility" },
				label: t("AppFooter.links.accessibility"),
			},
			imprint: { href: { path: "/imprint" }, label: t("AppFooter.links.imprint") },
		}) satisfies Record<string, { href: NuxtLinkProps["href"]; label: string }>,
);
</script>

<template>
	<footer class="border-t border-neutral-200 dark:border-neutral-700">
		<div class="container py-6 text-sm text-neutral-600 dark:text-neutral-400">
			<SocialMediaLinks class="mb-6 sm:mb-4" />

			<div class="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div class="flex flex-wrap items-center gap-x-6 gap-y-2">
					<!-- The year in the browser can differ from the one in statically generated or cached html. -->
					<p class="tabular-nums" data-allow-mismatch="text" data-snapshot-ignore>
						{{ t("AppFooter.copyright", { year }) }}
					</p>

					<nav :aria-label="t('AppFooter.navigation-secondary')">
						<ul
							class="flex flex-wrap items-center gap-x-6 gap-y-2 pointer-coarse:gap-y-6"
							role="list"
						>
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
				</div>

				<!-- The stored color scheme is only known in the browser. -->
				<ClientOnly>
					<ColorSchemeSwitcher />
					<template #fallback>
						<!-- Has the size of the switcher, so that the footer does not shift. -->
						<div
							class="-mx-2 h-8 w-24 pointer-coarse:-mx-3.5 pointer-coarse:h-11 pointer-coarse:w-33"
						/>
					</template>
				</ClientOnly>
			</div>
		</div>
	</footer>
</template>
