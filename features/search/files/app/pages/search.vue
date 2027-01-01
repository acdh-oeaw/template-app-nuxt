<script lang="ts" setup>
import { computed } from "vue";

import HighlightedText from "#/app/components/highlighted-text.vue";
import MainContent from "#/app/components/main-content.vue";
import PageTitle from "#/app/components/ui/page-title.vue";
import { usePageMetadata } from "#/app/composables/use-page-metadata.ts";
import { useTranslations } from "#/app/composables/use-translations.ts";
import { navigateTo, useFetch, useRoute, useSeoMeta } from "#app";
import { NuxtLink } from "#components";
import { useLocalePath } from "#imports";

const t = useTranslations();
const localePath = useLocalePath();
const route = useRoute();

const query = computed(() => (typeof route.query.q === "string" ? route.query.q.trim() : ""));
const page = computed(() => {
	const value = Number(route.query.page ?? 1);
	return Number.isInteger(value) && value > 0 ? value : 1;
});

function getHref(q: string, page = 1) {
	return localePath({ path: "/search", query: { q, ...(page > 1 ? { page } : {}) } });
}

const { data, error } = await useFetch("/api/search", { query: { q: query, page } });

usePageMetadata({
	title: t("SearchPage.meta.title"),
});

useSeoMeta({
	/** Only the page itself should be found by search engines, not its results. */
	robots: computed(() => (query.value === "" ? undefined : "noindex")),
});

async function onSubmit(event: SubmitEvent) {
	const q = new FormData(event.currentTarget as HTMLFormElement).get("q");
	await navigateTo(getHref(typeof q === "string" ? q.trim() : ""));
}
</script>

<template>
	<MainContent class="container grid content-start gap-y-8 py-12">
		<PageTitle>{{ t("SearchPage.title") }}</PageTitle>

		<!-- Also works before hydration, because the browser then submits the form. -->
		<form
			:action="localePath({ path: '/search' })"
			class="flex flex-wrap items-end gap-4"
			role="search"
			@submit.prevent="onSubmit"
		>
			<label class="grid gap-1">
				{{ t("SearchPage.search-term") }}
				<input
					class="rounded-sm border border-neutral-500 bg-transparent px-3 py-1.5"
					maxlength="200"
					name="q"
					type="search"
					:value="query"
				/>
			</label>
			<button class="rounded-sm border border-neutral-500 px-3 py-1.5" type="submit">
				{{ t("SearchPage.search") }}
			</button>
		</form>

		<div aria-live="polite">
			<p v-if="error">{{ t("SearchPage.error") }}</p>
			<p v-else-if="query !== '' && data">
				{{ t("SearchPage.results", { count: data.total }, data.total) }}
			</p>
		</div>

		<template v-if="!error && data">
			<ul v-if="data.hits.length > 0" class="grid gap-y-6" role="list">
				<li v-for="hit of data.hits" :key="hit.id">
					<h2 class="font-semibold"><HighlightedText :segments="hit.title" /></h2>
					<p><HighlightedText :segments="hit.body" /></p>
				</li>
			</ul>

			<nav v-if="data.pageCount > 1" :aria-label="t('SearchPage.pagination')" class="flex gap-4">
				<NuxtLink
					v-if="data.page > 1"
					class="touch-target -my-1 inline-block py-1"
					:href="getHref(query, data.page - 1)"
					rel="prev"
				>
					{{ t("SearchPage.previous-page") }}
				</NuxtLink>
				<NuxtLink
					v-if="data.page < data.pageCount"
					class="touch-target -my-1 inline-block py-1"
					:href="getHref(query, data.page + 1)"
					rel="next"
				>
					{{ t("SearchPage.next-page") }}
				</NuxtLink>
			</nav>
		</template>
	</MainContent>
</template>
