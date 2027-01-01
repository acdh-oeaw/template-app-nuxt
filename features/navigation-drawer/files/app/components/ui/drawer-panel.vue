<script lang="ts" setup>
import { DrawerBackdrop, DrawerContent } from "@ui-sdk/vue/drawer";

import type { DrawerPanelProps, DrawerPanelSlots } from "#/app/components/ui/interfaces.ts";

defineOptions({ inheritAttrs: false });

const { label } = defineProps<DrawerPanelProps>();
defineSlots<DrawerPanelSlots>();
</script>

<template>
	<DrawerBackdrop class="bg-black/50" />
	<DrawerContent
		v-bind="$attrs"
		:aria-label="label"
		class="h-full w-80 max-w-[calc(100vw-3rem)] overflow-y-auto overscroll-contain border-s border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-900 noscript:w-full noscript:max-w-none noscript:border-0"
		keep-mounted
	>
		<slot />
	</DrawerContent>
</template>

<style>
/* Without javascript, nothing can open the panel, so it is always visible. In the same layer as the rule for `hidden`. */
@layer base {
	@media (scripting: none) {
		[data-slot="drawer-viewport"][hidden],
		[data-slot="drawer-content"][hidden] {
			display: block !important;
		}
	}
}
</style>
