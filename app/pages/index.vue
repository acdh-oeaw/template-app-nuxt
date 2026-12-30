<script lang="ts" setup>
import MainContent from "#/app/components/main-content.vue";
import PageTitle from "#/app/components/ui/page-title.vue";
import { usePageMetadata } from "#/app/composables/use-page-metadata.ts";
import { useTranslations } from "#/app/composables/use-translations.ts";

const t = useTranslations();

usePageMetadata({
	title: t("IndexPage.meta.title"),
});
</script>

<template>
	<MainContent class="container grid content-start gap-y-8 py-12">
		<div class="grid gap-y-4">
			<PageTitle>{{ t("IndexPage.title") }}</PageTitle>
			<p class="max-w-prose text-lg text-neutral-600 dark:text-neutral-400">
				{{ t("IndexPage.introduction") }}
			</p>
		</div>
	</MainContent>
</template>
