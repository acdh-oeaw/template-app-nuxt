<script lang="ts" setup>
import ContactForm from "#/app/components/contact-form.vue";
import MainContent from "#/app/components/main-content.vue";
import PageTitle from "#/app/components/ui/page-title.vue";
import { usePageMetadata } from "#/app/composables/use-page-metadata.ts";
import { useTranslations } from "#/app/composables/use-translations.ts";

const t = useTranslations();

usePageMetadata({
	title: t("ContactPage.meta.title"),
});
</script>

<template>
	<MainContent class="container grid content-start gap-y-8 py-12">
		<PageTitle>{{ t("ContactPage.title") }}</PageTitle>
		<ContactForm />
	</MainContent>
</template>
