<script lang="ts" setup>
import { computed } from "vue";

import MainContent from "#/app/components/main-content.vue";
import PageTitle from "#/app/components/ui/page-title.vue";
import { useLocale } from "#/app/composables/use-locale.ts";
import { usePageMetadata } from "#/app/composables/use-page-metadata.ts";
import { useTranslations } from "#/app/composables/use-translations.ts";
import { accessibilityStatement } from "#/app/config/accessibility-statement.config.ts";

const t = useTranslations();
const locale = useLocale();

const { email, reviewedOn } = accessibilityStatement;

const date = computed(() =>
	new Intl.DateTimeFormat(locale.value, { dateStyle: "long", timeZone: "UTC" }).format(
		new Date(reviewedOn),
	),
);

usePageMetadata({
	title: t("AccessibilityPage.meta.title"),
});
</script>

<template>
	<MainContent class="container grid content-start gap-y-8 py-12">
		<PageTitle>{{ t("AccessibilityPage.title") }}</PageTitle>

		<div class="prose max-w-3xl prose-neutral dark:prose-invert">
			<p>{{ t("AccessibilityPage.introduction") }}</p>

			<h2>{{ t("AccessibilityPage.status.title") }}</h2>
			<p>{{ t("AccessibilityPage.status.text") }}</p>

			<h2>{{ t("AccessibilityPage.measures.title") }}</h2>
			<ul>
				<li>{{ t("AccessibilityPage.measures.structure") }}</li>
				<li>{{ t("AccessibilityPage.measures.skip-link") }}</li>
				<li>{{ t("AccessibilityPage.measures.display") }}</li>
				<li>{{ t("AccessibilityPage.measures.tests") }}</li>
			</ul>

			<h2>{{ t("AccessibilityPage.limitations.title") }}</h2>
			<p>{{ t("AccessibilityPage.limitations.text") }}</p>

			<h2>{{ t("AccessibilityPage.feedback.title") }}</h2>
			<p>{{ t("AccessibilityPage.feedback.text") }}</p>
			<p>
				<a :href="`mailto:${email}`">{{ email }}</a>
			</p>

			<h2>{{ t("AccessibilityPage.review.title") }}</h2>
			<p>{{ t("AccessibilityPage.review.text", { date }) }}</p>
		</div>
	</MainContent>
</template>
