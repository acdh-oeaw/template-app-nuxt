<script lang="ts" setup>
import Imprint from "@/components/imprint.vue";
import MainContent from "@/components/main-content.vue";
import PageTitle from "@/components/ui/page-title.vue";
import { usePageMetadata } from "@/composables/use-page-metadata.ts";
import { useTranslations } from "@/composables/use-translations.ts";

const t = useTranslations();

usePageMetadata({
	title: t("ImprintPage.meta.title"),
});
</script>

<template>
	<MainContent class="container grid content-start gap-y-8 py-8">
		<PageTitle>{{ t("ImprintPage.title") }}</PageTitle>
		<Imprint />
	</MainContent>
</template>
