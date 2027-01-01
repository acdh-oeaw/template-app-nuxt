<script lang="ts" setup>
import { Drawer } from "@ui-sdk/vue/drawer";
import { onMounted, ref } from "vue";

import type { DrawerEmits, DrawerProps, DrawerSlots } from "#/app/components/ui/interfaces.ts";

const { open } = defineProps<DrawerProps>();
const emit = defineEmits<DrawerEmits>();
defineSlots<DrawerSlots>();

/** Without javascript, the panel is part of the page, so screen readers must not ignore the rest. */
const isModal = ref(false);

onMounted(() => {
	isModal.value = true;
});
</script>

<template>
	<Drawer :modal="isModal" :open="open" side="end" @update:open="emit('update:open', $event)">
		<slot />
	</Drawer>
</template>
