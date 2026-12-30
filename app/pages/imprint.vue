<script lang="ts" setup>
import Imprint from "#/app/components/imprint.vue";
import MainContent from "#/app/components/main-content.vue";
import PageTitle from "#/app/components/ui/page-title.vue";
import { usePageMetadata } from "#/app/composables/use-page-metadata.ts";
import { useTranslations } from "#/app/composables/use-translations.ts";

const t = useTranslations();

usePageMetadata({
	title: t("ImprintPage.meta.title"),
});
</script>

<template>
	<MainContent class="container grid content-start gap-y-8 py-12">
		<PageTitle>{{ t("ImprintPage.title") }}</PageTitle>
		<Imprint />
	</MainContent>
</template>
