<script lang="ts" setup>
import MainContent from "@/components/main-content.vue";
import PageTitle from "@/components/ui/page-title.vue";
import { usePageMetadata } from "@/composables/use-page-metadata.ts";
import { useTranslations } from "@/composables/use-translations.ts";

const t = useTranslations();

usePageMetadata({
	title: t("IndexPage.meta.title"),
});
</script>

<template>
	<MainContent class="container grid content-start gap-y-8 py-8">
		<PageTitle>{{ t("IndexPage.title") }}</PageTitle>
	</MainContent>
</template>
