<script lang="ts" setup>
import { defineAsyncComponent } from "vue";

import { ClientOnly } from "#components";

/** Only in development, so it is not part of the build. */
const VueQueryDevtools = import.meta.dev
	? defineAsyncComponent(async () => {
			const { VueQueryDevtools } = await import("@tanstack/vue-query-devtools");
			return VueQueryDevtools;
		})
	: null;
</script>

<template>
	<ClientOnly v-if="VueQueryDevtools != null">
		<VueQueryDevtools button-position="bottom-left" />
	</ClientOnly>
</template>
