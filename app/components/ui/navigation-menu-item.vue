<script lang="ts" setup>
import { NavigationMenuItem } from "@ui-sdk/vue/navigation-menu";

import type { NavigationMenuItemSlots } from "#/app/components/ui/interfaces.ts";

defineSlots<NavigationMenuItemSlots>();
</script>

<template>
	<NavigationMenuItem>
		<slot />
	</NavigationMenuItem>
</template>
