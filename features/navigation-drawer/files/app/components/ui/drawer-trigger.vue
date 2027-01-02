<script lang="ts" setup>
import { DrawerTrigger } from "@ui-sdk/vue/drawer";

import type { DrawerTriggerSlots } from "#/app/components/ui/interfaces.ts";

defineSlots<DrawerTriggerSlots>();
</script>

<template>
	<DrawerTrigger>
		<slot />
	</DrawerTrigger>
</template>
