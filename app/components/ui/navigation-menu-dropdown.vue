<script lang="ts" setup>
import { ChevronDownIcon } from "@lucide/vue";
import {
	NavigationMenuContent,
	NavigationMenuItem,
	NavigationMenuTrigger,
} from "@ui-sdk/vue/navigation-menu";

import type {
	NavigationMenuDropdownProps,
	NavigationMenuDropdownSlots,
} from "#/app/components/ui/interfaces.ts";

const { label } = defineProps<NavigationMenuDropdownProps>();
defineSlots<NavigationMenuDropdownSlots>();
</script>

<template>
	<NavigationMenuItem class="group/item">
		<!-- Also marked when one of its links is the current page, because the dropdown is closed. -->
		<NavigationMenuTrigger
			class="group/trigger touch-target -my-1 inline-flex items-center gap-x-1.5 py-1 underline-offset-4 group-has-aria-current-page/item:text-neutral-950 group-has-aria-current-page/item:underline hover:text-neutral-950 data-open:text-neutral-950 dark:group-has-aria-current-page/item:text-white dark:hover:text-white dark:data-open:text-white"
		>
			{{ label }}
			<ChevronDownIcon
				aria-hidden="true"
				class="size-4 shrink-0 transition group-data-open/trigger:rotate-180"
			/>
		</NavigationMenuTrigger>

		<!-- Links of closed dropdowns are kept in the page for crawlers, and to mark the trigger. -->
		<NavigationMenuContent
			align="start"
			class="max-h-(--available-height) min-w-40 overflow-y-auto rounded-sm border border-neutral-200 bg-white text-neutral-600 shadow-lg dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400"
			keep-mounted
			side="bottom"
			:side-offset="8"
		>
			<ul class="py-1" role="list">
				<slot />
			</ul>
		</NavigationMenuContent>
	</NavigationMenuItem>
</template>
