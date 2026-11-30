<script lang="ts" setup>
import TailwindIndicator from "#/app/components/tailwind-indicator.vue";
import { NuxtLayout, NuxtLoadingIndicator, NuxtPage, NuxtRouteAnnouncer } from "#components";
</script>

<template>
	<NuxtLayout>
		<NuxtPage />
		<NuxtLoadingIndicator class="bg-neutral-950 dark:bg-white" :color="false" />
		<TailwindIndicator />
		<NuxtRouteAnnouncer />
	</NuxtLayout>
</template>
