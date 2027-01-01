<script lang="ts" setup>
import RichText from "@acdh-oeaw/cms/nuxt/rich-text";
import { computed } from "vue";

import MainContent from "#/app/components/main-content.vue";
import PageTitle from "#/app/components/ui/page-title.vue";
import { useLocale } from "#/app/composables/use-locale.ts";
import { usePageMetadata } from "#/app/composables/use-page-metadata.ts";
import { formatDate } from "#/app/utils/format-date.ts";
import { createError, useFetch, useRoute } from "#app";

const locale = useLocale();
const route = useRoute();

const id = "id" in route.params ? route.params.id : "";
const url = computed(() => `/api/content/${locale.value}/news/${encodeURIComponent(id)}` as const);
const { data: entry, error } = await useFetch(url, {
	/** Shows drafts to editors. */
	query: { preview: route.query.preview === undefined ? undefined : "" },
});

if (error.value != null) {
	throw createError({ status: error.value.status ?? 500, fatal: true });
}

usePageMetadata({
	description: computed(() => entry.value?.summary ?? ""),
	title: computed(() => entry.value?.title ?? ""),
});
</script>

<template>
	<MainContent class="container grid content-start gap-y-8 py-12">
		<article v-if="entry" class="grid gap-y-8">
			<header class="grid gap-y-2">
				<PageTitle>{{ entry.title }}</PageTitle>
				<time :datetime="entry.publicationDate">
					{{ formatDate(entry.publicationDate, locale) }}
				</time>
			</header>
			<img
				v-if="entry.image"
				v-bind="entry.image"
				class="h-auto max-w-full"
				sizes="(min-width: 48rem) 48rem, 100vw"
			/>
			<div class="prose max-w-3xl prose-neutral dark:prose-invert">
				<RichText :value="entry.content" />
			</div>
		</article>
	</MainContent>
</template>
