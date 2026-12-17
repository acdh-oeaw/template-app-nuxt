<script lang="ts" setup>
import Centered from "#/app/components/ui/centered.vue";
import { useTranslations } from "#/app/composables/use-translations.ts";
import { NuxtErrorBoundary } from "#components";

const t = useTranslations();
</script>

<template>
	<NuxtErrorBoundary>
		<slot />

		<template #error="{ error }">
			<div class="relative">
				<Centered>
					<p>{{ t("ErrorBoundary.error") }}: {{ error }}</p>
				</Centered>
			</div>
		</template>
	</NuxtErrorBoundary>
</template>
