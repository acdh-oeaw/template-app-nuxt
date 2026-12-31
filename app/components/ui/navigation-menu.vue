<script lang="ts" setup>
import { NavigationMenu, NavigationMenuList } from "@ui-sdk/vue/navigation-menu";

/** Row of links and dropdowns, which closes dropdowns when focus moves elsewhere. */
const { label } = defineProps<{ label: string }>();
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
