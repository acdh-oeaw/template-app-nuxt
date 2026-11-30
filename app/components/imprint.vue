<script lang="ts" setup>
import { computed, watch } from "vue";

import { useLocale } from "#/app/composables/use-locale.ts";
import { createError, showError, useFetch } from "#app";

const locale = useLocale();
const url = computed(() => `/api/imprint/${locale.value}`);
const imprint = await useFetch(url, {
	responseType: "text",
	onRequestError() {
		throw createError({ statusCode: 502, statusMessage: "Failed to load imprint" });
	},
});

watch(
	imprint.error,
	(error) => {
		if (error != null) {
			showError({
				fatal: true,
				statusCode: error.statusCode ?? 502,
				statusMessage: "Failed to load imprint",
			});
		}
	},
	{ immediate: true },
);
</script>

<template>
	<!-- oxlint-disable vue/no-v-html -->
	<div
		v-if="imprint.data.value"
		class="prose max-w-3xl dark:prose-invert"
		v-html="imprint.data.value"
	/>
	<!-- oxlint-enable vue/no-v-html -->
</template>
