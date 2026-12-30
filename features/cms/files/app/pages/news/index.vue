<script lang="ts" setup>
import { computed } from "vue";

import MainContent from "#/app/components/main-content.vue";
import PageTitle from "#/app/components/ui/page-title.vue";
import { useLocale } from "#/app/composables/use-locale.ts";
import { usePageMetadata } from "#/app/composables/use-page-metadata.ts";
import { useTranslations } from "#/app/composables/use-translations.ts";
import { formatDate } from "#/app/utils/format-date.ts";
import { createError, useFetch } from "#app";
import { NuxtLinkLocale } from "#components";

const locale = useLocale();
const t = useTranslations();

const url = computed(() => `/api/content/${locale.value}/news` as const);
const { data: news, error } = await useFetch(url);

if (error.value != null) {
	throw createError({ status: error.value.status ?? 500, fatal: true });
}

usePageMetadata({
	title: t("NewsPage.meta.title"),
});
</script>

<template>
	<MainContent class="container grid content-start gap-y-8 py-12">
		<PageTitle>{{ t("NewsPage.title") }}</PageTitle>

		<ul v-if="news != null && news.length > 0" class="grid gap-y-6" role="list">
			<li v-for="entry of news" :key="entry.id">
				<article class="grid gap-y-1">
					<h2 class="font-semibold">
						<NuxtLinkLocale
							class="touch-target -my-1 inline-block py-1"
							:href="{ path: `/news/${entry.id}` }"
						>
							{{ entry.title }}
						</NuxtLinkLocale>
					</h2>
					<time :datetime="entry.publicationDate">
						{{ formatDate(entry.publicationDate, locale) }}
					</time>
					<p>{{ entry.summary }}</p>
				</article>
			</li>
		</ul>
		<p v-else>{{ t("NewsPage.empty") }}</p>
	</MainContent>
</template>
