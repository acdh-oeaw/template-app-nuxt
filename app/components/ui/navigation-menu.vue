<script lang="ts" setup>
import { NavigationMenu, NavigationMenuList } from "@ui-sdk/vue/navigation-menu";

import type { NavigationMenuProps, NavigationMenuSlots } from "#/app/components/ui/interfaces.ts";

const { label } = defineProps<NavigationMenuProps>();
defineSlots<NavigationMenuSlots>();
</script>

<template>
	<NavigationMenu :aria-label="label" :open-on-hover="false">
		<NavigationMenuList
			class="flex flex-wrap items-center gap-x-6 gap-y-2 pointer-coarse:gap-y-6"
			role="list"
		>
			<slot />
		</NavigationMenuList>
	</NavigationMenu>
</template>
