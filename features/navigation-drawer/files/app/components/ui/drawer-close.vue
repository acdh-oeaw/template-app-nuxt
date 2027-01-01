<script lang="ts" setup>
import { DrawerClose } from "@ui-sdk/vue/drawer";

import type { DrawerCloseSlots } from "#/app/components/ui/interfaces.ts";

defineSlots<DrawerCloseSlots>();
</script>

<template>
	<DrawerClose class="noscript:hidden">
		<slot />
	</DrawerClose>
</template>
