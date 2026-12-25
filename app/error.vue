<script lang="ts" setup>
import { computed } from "vue";

import MainContent from "#/app/components/main-content.vue";
import PageTitle from "#/app/components/ui/page-title.vue";
import { useTranslations } from "#/app/composables/use-translations.ts";
import { clearError, useHead, useSeoMeta } from "#app";
import { NuxtLayout } from "#components";
import { useLocalePath } from "#imports";

const { error } = defineProps<{
	error:
		| Error
		| {
				url: string;
				status: number;
				statusText: string;
				message: string;
				description: string;
		  };
}>();

// const locale = useLocale();
const t = useTranslations();
const localePath = useLocalePath();

const isNotFoundPage = computed(() => {
	return "status" in error && error.status === 404;
});

/** The default layout renders inside this component and sets its own default title. */
useHead(
	{
		title: computed(() => {
			return isNotFoundPage.value ? t("NotFoundPage.meta.title") : t("ErrorPage.meta.title");
		}),
	},
	{ tagPriority: "high" },
);

useSeoMeta({
	robots: {
		noindex: true,
	},
});

function onReset() {
	void clearError({ redirect: localePath({ name: "index" }) });
}
</script>

<template>
	<NuxtLayout>
		<MainContent class="grid min-h-full place-content-center place-items-center gap-y-3">
			<template v-if="isNotFoundPage">
				<PageTitle>{{ t("NotFoundPage.title") }}</PageTitle>
			</template>

			<template v-else>
				<PageTitle>{{ t("ErrorPage.title") }}</PageTitle>
				<div class="flex items-center gap-4">
					<span>{{ "status" in error ? error.status : 500 }}</span>
					<span>{{ error.message }}</span>
				</div>
				<div>
					<button @click="onReset">
						{{ t("ErrorPage.try-again") }}
					</button>
				</div>
			</template>
		</MainContent>
	</NuxtLayout>
</template>
