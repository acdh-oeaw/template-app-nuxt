<script lang="ts" setup>
import { CollapsibleTrigger } from "@ui-sdk/vue/collapsible";

import type { CollapsibleTriggerSlots } from "#/app/components/ui/interfaces.ts";

defineSlots<CollapsibleTriggerSlots>();
</script>

<template>
	<CollapsibleTrigger>
		<slot />
	</CollapsibleTrigger>
</template>
