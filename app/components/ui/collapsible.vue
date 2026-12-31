<script lang="ts" setup>
import { Collapsible, createCollapsibleController } from "@ui-sdk/vue/collapsible";

import type {
	CollapsibleEmits,
	CollapsibleProps,
	CollapsibleSlots,
} from "#/app/components/ui/interfaces.ts";

const { open } = defineProps<CollapsibleProps>();
const emit = defineEmits<CollapsibleEmits>();
defineSlots<CollapsibleSlots>();

const controller = createCollapsibleController();
</script>

<template>
	<Collapsible
		:controller="controller"
		:open="open"
		@keydown.esc="controller.close()"
		@update:open="emit('update:open', $event)"
	>
		<slot />
	</Collapsible>
</template>
